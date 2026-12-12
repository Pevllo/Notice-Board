# Releasing version 1.1 (new page design)

Steps needed to release a new version under each model. Use this for the "effort to release" comparison.
Timings are not recorded here: the team must measure its own.

Shared first step: change the code, and change the version from 1.0 to 1.1 in the config files.

## Containers

1. `docker compose up --build -d` (rebuilds the image and replaces the app container)

## Kubernetes and hybrid

1. Build the image (done by the Compose command above, or `docker build -t notice-board:1.1 app`).
2. `minikube image load notice-board:1.1`
3. `kubectl apply -f k8s/config-hybrid.yaml -f k8s/app.yaml` (use `config-stage3.yaml` for Stage 3)

Kubernetes replaces the Pods a few at a time (a rolling update).

## Virtual machine

On the laptop:

1. `tar -czf $env:TEMP\notice-board.tar.gz --exclude=node_modules --exclude=dist app db vm`
2. `scp $env:TEMP\notice-board.tar.gz pavlly@192.168.117.10:~/`

On the VM:

3. `sudo tar -xzf ~/notice-board.tar.gz -C /opt/notice-board`
4. `cd /opt/notice-board/app/client && sudo npm ci && sudo npm run build`
5. `cd /opt/notice-board/app/server && sudo npm ci --omit=dev`
6. `sudo sed -i 's/^APP_VERSION=.*/APP_VERSION=1.1/' /etc/noticeboard.env`
7. `sudo systemctl restart noticeboard`
8. `curl -s http://127.0.0.1:3000/api/info`
