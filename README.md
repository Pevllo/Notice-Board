# Course Notice Board: One Service, Four Ways

CET 322 Introduction to Cloud Computing, course project, Track B (Education).

Instructors post announcements and students read them. The same service is deployed on a virtual machine,
in containers, on Kubernetes, and as a hybrid of all three.

## How it works

```
Browser -> Node.js app (React page + API) -> PostgreSQL
```

| Stage | App runs on | Database runs on | Open it at |
|---|---|---|---|
| 1. Virtual machine | Ubuntu VM, systemd service behind Nginx | Same VM | `http://<VM address>` |
| 2. Containers | Docker container | Docker container with a volume | `http://localhost:8080` |
| 3. Kubernetes | Deployment, 2 replicas | Pod with a PersistentVolumeClaim | URL from `minikube service` |
| 4. Hybrid | The same Deployment and image | The Stage 1 VM | URL from `minikube service` |

#### Hybrid design

```
Windows laptop
+-----------------------------+        +---------------------------+
| minikube (Kubernetes)       |        | VMware VM (Ubuntu 24.04)  |
|  Service -> app Pod --------+--5432->|  PostgreSQL               |
|          -> app Pod --------+------->|  192.168.117.10           |
+-----------------------------+        +---------------------------+
```

- **App on Kubernetes:** it stores nothing itself, so Pods can be deleted or multiplied freely.
- **Database on the VM:** it holds the data, so its address and disk do not depend on any Pod.

## Requirements

Git, Docker Desktop, minikube, kubectl and VMware Workstation with an Ubuntu 24.04 VM.
Node.js 24 is needed on the laptop only for [local development](#local-development).

Commands marked `powershell` run on the Windows laptop, from the project folder.

## First-time setup

```powershell
git clone https://github.com/Pevllo/Notice-Board.git
cd Notice-Board
Copy-Item .env.example .env
notepad .env
```

In `.env`, replace `change-me` with your own `DB_PASSWORD`. Use the same password in every stage.
`.env` is ignored by Git: never commit a real password.

## Stage 1: Virtual machine

Follow [vm/INSTALL.md](vm/INSTALL.md). Step 8 there is only needed for Stage 4.

**Check:** `http://192.168.117.10` opens in the laptop's browser.

## Stage 2: Containers

```powershell
docker compose up --build -d
```

Open `http://localhost:8080`. If that port is taken, set `APP_PORT` in `.env`.

Stop it with:

```powershell
docker compose down
```

The notices are kept in a volume. `docker compose down -v` **deletes** them.
The database password is set when the volume is first created, so changing `.env` later does not change it.

## Stage 3: Kubernetes

1. Start the cluster, then build and load the image:

   ```powershell
   minikube start --driver=docker --memory=4096 --cpus=2
   docker build -t notice-board:1.1 app
   minikube image load notice-board:1.1
   ```

2. Create the Secret. Edit `k8s/secret.yaml` and set the password before applying it:

   ```powershell
   Copy-Item k8s/secret.example.yaml k8s/secret.yaml
   notepad k8s/secret.yaml
   kubectl apply -f k8s/secret.yaml
   ```

3. Deploy the database and the app:

   ```powershell
   kubectl create configmap notice-board-init --from-file=db/init.sql
   kubectl apply -f k8s/config-stage3.yaml -f k8s/postgres.yaml -f k8s/app.yaml
   kubectl rollout status deployment/notice-board
   ```

4. Open the app, and keep this terminal open:

   ```powershell
   minikube service notice-board --url
   ```

**Self-healing:** list the Pods, delete one, and list them again.

```powershell
kubectl get pods -l app=notice-board
kubectl delete pod <pod-name>
kubectl get pods -l app=notice-board
```

**Scaling:**

```powershell
kubectl scale deployment notice-board --replicas=4
```

The page footer shows which Pod answered.

## Stage 4: Hybrid

Before you start:

- The VM is running and steps 1 to 8 of [vm/INSTALL.md](vm/INSTALL.md) are done.
- The password in the Kubernetes Secret is the same as the database password on the VM.

```powershell
kubectl delete deployment/postgres service/postgres --ignore-not-found
kubectl apply -f k8s/config-hybrid.yaml -f k8s/app.yaml
kubectl rollout restart deployment/notice-board
kubectl rollout status deployment/notice-board
```

If your VM has another address, change `DB_HOST` in [k8s/config-hybrid.yaml](k8s/config-hybrid.yaml) first.

**Check that data survives:** post a notice, delete the app Pods, wait a few seconds and reload the page.

```powershell
kubectl delete pod -l app=notice-board
```

On the VM, the same notice is in the database:

```bash
psql -h localhost -U notice -d notices -c "SELECT * FROM notices;"
```

To go back to Stage 3:

```powershell
kubectl apply -f k8s/config-stage3.yaml -f k8s/postgres.yaml
kubectl rollout restart deployment/notice-board
```

Each database keeps its own notices.

## Releasing a new version

See [docs/release-1.1.md](docs/release-1.1.md) for the steps used for version 1.1 under each model.

## Local development

```powershell
docker run -d --name notice-dev-db -e POSTGRES_USER=notice -e POSTGRES_DB=notices -e POSTGRES_PASSWORD=your-password -p 127.0.0.1:5433:5432 postgres:16
Get-Content db/init.sql | docker exec -i notice-dev-db psql -U notice -d notices
cd app/client; npm ci; npm run build
cd ../server; npm ci; npm run dev
```

Wait a few seconds after the first command before running the second.
Use the same password as `DB_PASSWORD` in `.env`, then open `http://localhost:3000`.

## API

| Method and path | Purpose |
|---|---|
| `GET /api/notices` | List notices, newest first |
| `POST /api/notices` | Create a notice (`course`, `title`, `body`, `author`) |
| `GET /api/info` | Name of the server or Pod that answered, and the version |
| `GET /health` | Is the app process alive? |
| `GET /ready` | Can the app reach the database? |

## Troubleshooting

| Problem | Likely cause |
|---|---|
| Nginx shows `502 Bad Gateway` | The app is not running: `sudo journalctl -u noticeboard -n 20` |
| `/ready` returns 503 | The database is stopped or unreachable, or the password differs |
| Pods stay `0/1` ready | Same as above: check the Secret and `DB_HOST` |
| The VM has no IPv4 address | Set its adapters to NAT and Host-only in VMware |
| The VM shows the old page after an update | Check that the new archive was copied and `npm run build` ran again |

## Project files

| Path | Contents |
|---|---|
| [app/](app/) | React page, Express server and Dockerfile |
| [db/init.sql](db/init.sql) | Database table |
| [compose.yaml](compose.yaml) | Stage 2 containers |
| [k8s/](k8s/) | Kubernetes YAML for Stages 3 and 4 |
| [vm/](vm/) | VM installation steps, service and Nginx config |

## AI tools and credits

AI assistance (Claude) was used to write code, configuration and documentation, and Figma's AI was used for
the page design. Built with open-source software: Node.js, Express, node-postgres, React, Vite, PostgreSQL,
Nginx, Docker and Kubernetes (minikube).
