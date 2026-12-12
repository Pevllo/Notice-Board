# Stage 1: notice board on an Ubuntu VM

Ubuntu 24.04 on VMware Workstation. Adapter 1 is **NAT** (internet), adapter 2 is **Host-only** (laptop and Kubernetes).
If your adapter names or addresses differ (`ip -4 a`), use yours.

Never write the real database password in this file.

## 1. Copy the code to the VM

On the **laptop**, in the project folder (use the VM's current host-only address):

```powershell
tar -czf $env:TEMP\notice-board.tar.gz --exclude=node_modules --exclude=dist app db vm
scp $env:TEMP\notice-board.tar.gz pavlly@192.168.117.128:~/
ssh pavlly@192.168.117.128
```

Every command below runs **on the VM**.

```bash
sudo mkdir -p /opt/notice-board
sudo tar -xzf ~/notice-board.tar.gz -C /opt/notice-board
```

## 2. Install the software

```bash
sudo apt update
sudo apt install -y nginx postgresql curl
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash -
sudo apt install -y nodejs
node --version
```

`node --version` must show `v24`. `/usr/bin/node` is what the service runs.

## 3. Create the database

`\password` asks for the password without showing it. Use the `DB_PASSWORD` value from the laptop's `.env`,
so that Kubernetes can log in during Stage 4.

```bash
sudo -u postgres psql -c "CREATE USER notice;"
sudo -u postgres psql -c "\password notice"
sudo -u postgres createdb -O notice notices
psql -h localhost -U notice -d notices -f /opt/notice-board/db/init.sql
```

Loading the table as `notice` makes that user its owner.

## 4. Build the app

```bash
cd /opt/notice-board/app/client && sudo npm ci && sudo npm run build
cd /opt/notice-board/app/server && sudo npm ci --omit=dev
```

## 5. Run it as a service

```bash
sudo useradd --system --no-create-home --shell /usr/sbin/nologin noticeboard
sudo install -m 600 /dev/null /etc/noticeboard.env
sudo nano /etc/noticeboard.env
```

Type these lines, with the same password as in step 3:

```
PORT=3000
APP_VERSION=1.1
DB_HOST=localhost
DB_NAME=notices
DB_USER=notice
DB_PASSWORD=your-password-here
```

```bash
sudo cp /opt/notice-board/vm/noticeboard.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable noticeboard
sudo systemctl restart noticeboard
curl -s http://127.0.0.1:3000/ready
```

`restart` matters if an older service with the same name is already running: `enable --now` would leave
the old program running. If port 3000 is already in use by an older app, find it with `sudo ss -ltnp | grep :3000`, stop it,
then run `sudo systemctl restart noticeboard`.

## 6. Put Nginx in front

Disable the old site (this removes only the link, not the files):

```bash
ls -l /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/*
ls /etc/nginx/conf.d/      # an old site may be here; rename it so it no longer ends in .conf
sudo cp /opt/notice-board/vm/nginx-noticeboard.conf /etc/nginx/sites-available/noticeboard
sudo ln -s /etc/nginx/sites-available/noticeboard /etc/nginx/sites-enabled/noticeboard
sudo nginx -t && sudo systemctl reload nginx
```

**Check:** the laptop's browser shows the notice board at the VM's address, and it still does after `sudo reboot`.

## 7. Give the VM a fixed address

Kubernetes needs an address that does not change.

```bash
CON=$(nmcli -g GENERAL.CONNECTION device show ens37)
sudo nmcli connection modify "$CON" ipv4.method manual ipv4.addresses 192.168.117.10/24 ipv4.never-default yes
sudo nmcli connection up "$CON"
```

An SSH session on the old address stops here. Reconnect with `ssh pavlly@192.168.117.10`.

## 8. Let Kubernetes reach the database (Stage 4)

```bash
echo "listen_addresses = '*'" | sudo tee /etc/postgresql/16/main/conf.d/noticeboard.conf
echo "host  notices  notice  192.168.117.0/24  scram-sha-256" | sudo tee -a /etc/postgresql/16/main/pg_hba.conf
sudo systemctl restart postgresql
sudo ufw status
```

`pg_hba.conf` is what restricts access: only this user and database, only from the host-only network.
If `ufw` is active, also run `sudo ufw allow from 192.168.117.0/24 to any port 5432 proto tcp`.
