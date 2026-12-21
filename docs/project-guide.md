# Course Notice Board: project guide

As of 2026-12-21. Copy of the Claude Docs guide, kept in the repository.

## What the project does

The Course Notice Board lets instructors post announcements and students read them. The same service is deployed four ways: on a virtual machine, in containers, on Kubernetes, and as a hybrid of all three.

The service has two components:

- **The app:** a Node.js server using Express. It serves a React page and a JSON API.
- **The database:** PostgreSQL 16. It stores every notice.

Each notice has a course, title, body and author. The database adds an id and a timestamp.

- The page lists notices newest first and has a form to post one.
- The footer shows which server answered and the app version.

The course marks deployment, operation, measurement and explanation. The app's features are kept small on purpose.

## Cloud computing concepts

Each concept is explained in plain words, then tied to where it appears in this project.

- **Virtual machine (VM).** A computer simulated by software. A hypervisor shares one physical machine among several VMs, each with its own operating system. *In this project:* the Ubuntu 24.04 VM runs the app and the database in Stage 1, and holds only the database in Stage 4.
- **Hypervisor.** The software that runs VMs. *In this project:* VMware Workstation 17 runs the VM on the laptop.
- **Container.** A process packaged with the files it needs. It shares the host's kernel, so it starts in seconds and is lighter than a VM. *In this project:* Stage 2 runs the app in containers.
- **Image and container.** An image is a read-only template. A container is a running copy of one image. *In this project:* `notice-board:1.1` is the image, and each app Pod runs a container from it.
- **Container orchestration.** Software that places containers on machines, restarts failed ones and changes how many run. *In this project:* Kubernetes does this, run locally with minikube.
- **Cluster, node and Pod.** A cluster is a set of machines, called nodes, managed as one. A Pod is the smallest unit Kubernetes runs: one or more containers that share an address. Pods are disposable. *In this project:* minikube is a one-node cluster on the laptop, and each app Pod runs one app container.
- **Deployment.** Tells Kubernetes which image to run and how many copies (replicas) to keep. If a Pod disappears, the Deployment starts a replacement. *In this project:* `notice-board` keeps 2 replicas and `postgres` keeps 1.
- **Service.** A stable address in front of changing Pods. It sends traffic only to Pods that are ready. *In this project:* the `notice-board` Service is type NodePort, so the laptop can reach it.
- **Self-healing.** Kubernetes replaces Pods that are deleted or fail, and restarts crashed containers. *In this project:* deleting one app Pod gave a replacement that was ready in 6.2 s.
- **Scaling.** Changing the number of copies. Horizontal scaling adds copies rather than making each one bigger. *In this project:* `kubectl scale` moved from 2 to 4 replicas in 1.8 s.
- **Health probes.** A liveness probe asks whether the process is alive and restarts it if not. A readiness probe asks whether it can take traffic and removes it from the Service if not. *In this project:* `/health` is the liveness probe and `/ready` the readiness probe. Only `/ready` checks the database, so a database outage does not make Kubernetes restart healthy Pods.
- **ConfigMap and Secret.** A ConfigMap holds ordinary settings. A Secret holds sensitive values such as passwords. *In this project:* `notice-board-config` holds `DB_HOST` and the other settings, and `notice-board-secret` holds `DB_PASSWORD`. The Secret file is not committed to Git.
- **PersistentVolumeClaim (PVC).** A request for storage that outlives the Pod using it. *In this project:* the `postgres-data` claim of 1 GiB keeps the database files when the database Pod is replaced.
- **Stateless and stateful.** A stateless part keeps no data and can be replaced freely. A stateful part keeps data and needs stable storage. *In this project:* the app is stateless and the database is stateful.
- **Volume.** Storage that outlives a container. *In this project:* Compose keeps the database in the named volume `db-data`.
- **Docker network.** A private network where containers find each other by name. *In this project:* in Compose the app reaches the database at the host name `db`.
- **Reverse proxy.** A server that takes browser requests and forwards them to the app. *In this project:* Nginx listens on port 80 and forwards to the app on port 3000.
- **systemd service.** Linux's way to run a program in the background and start it at boot. `Restart=always` restarts it if it stops. *In this project:* `noticeboard.service` runs the app on the VM.
- **Hybrid architecture.** Combines models, placing each component where it suits best. *In this project:* the app runs on Kubernetes and the database runs on the VM.
- **Configuration from the environment.** Settings are given to the program from outside, not written into the code, so the same image runs anywhere. *In this project:* only `DB_HOST` changes between Stage 3 and Stage 4.
- **Graceful shutdown.** On a stop signal (SIGTERM), a program finishes current requests before it exits. *In this project:* the app stops accepting requests, closes the database pool, and exits. If that takes more than 10 seconds, it exits anyway.

## Architecture

```
Browser
  |
  v
+-------------------------- Windows laptop: Kubernetes (minikube) -----------+
|  Service: notice-board (NodePort)                                          |
|     |                         |                                            |
|     v                         v                                            |
|  App Pod 1 (port 3000)    App Pod 2 (port 3000)   keep no data             |
+--------------|-------------------------|-----------------------------------+
               |   port 5432             |
               v                         v
+------------------ VM at 192.168.117.10 (Ubuntu 24.04) --------------------+
|  PostgreSQL 16: notices table, port 5432. The data lives here.            |
+---------------------------------------------------------------------------+
```

The app on Kubernetes keeps no data. The database on the VM holds all of it. The Stage 1 and Stage 2 setups run the same app without Kubernetes.

## Stage 1: virtual machine

The app and the database run on one Ubuntu 24.04 VM in VMware Workstation. Opening `http://192.168.117.10` on the laptop shows the notice board.

**What a VM is.** The hypervisor (VMware) gives a guest operating system its own virtual CPU, memory, disk and network. The guest does not know it shares the laptop. This is the first model in the course: a full computer, running as software.

**Network.** The VM has two adapters:

- **NAT** gives the VM internet access.
- **Host-only** lets the laptop reach the VM. It has the fixed address `192.168.117.10`, which Stage 4 depends on.

**How it was built** (steps in `vm/INSTALL.md`):

1. Copy the project archive to the VM with `scp`.
2. Install Nginx, PostgreSQL 16 and Node.js 24. Node comes from the NodeSource repository, because Ubuntu's own version is older.
3. Create the database user `notice` and the database `notices`. Load `init.sql` as `notice`, so that `notice` owns the table.
4. Build the React page and install the server packages.
5. Run the app as the systemd service `noticeboard`, under its own system user. The database password is kept in `/etc/noticeboard.env`, which only root can read.
6. Put Nginx on port 80 in front of the app on port 3000.
7. Give the VM the fixed address.

**Reboot check.** The service is enabled, so it starts when the VM boots. After the VM was powered off and on, the page and `/ready` both returned 200 without any manual step.

**Limits of this stage.** One VM is one machine. If it stops, the app stops. Its start time is much longer than a container's, and that is measured in `docs/measurements.md`.

## Stage 2: containers

The app and PostgreSQL run as two containers on one Docker network. Docker Compose starts both with one command. On this laptop the page opens at `http://localhost:8088`, the port set by `APP_PORT`.

**Image and container.** The Dockerfile describes an image, `notice-board:1.1`. Starting the image creates a container. The app's Pods in Stage 3 run containers from the same image.

**The Dockerfile has two stages:**

1. A build stage with Node 24 compiles the React page.
2. The final image holds only the server and the compiled page, about 258 MB. It runs as the non-root user `node`.

The last line starts Node directly (`CMD ["node", "index.js"]`), not through npm. Docker stops a container by sending it SIGTERM. Only a process started directly receives that signal, so the app can close cleanly.

**Compose** (`compose.yaml`) defines two services:

- `app` is built from the Dockerfile. It waits until the database reports healthy, and it restarts unless stopped by hand.
- `db` is the official `postgres:16` image. A health check runs `pg_isready`. `init.sql` is mounted into `/docker-entrypoint-initdb.d`, which runs it only when the data volume is empty.

Both services join one network called `board`. On that network the app reaches the database by the name `db`, not by an IP address.

**Data survives restarts.** The database files are in the named volume `db-data`. `docker compose down` removes the containers but keeps the volume. `docker compose down -v` also deletes the volume and the notices in it.

**Passwords.** `DB_PASSWORD` is read from `.env`, which Git ignores. Compose refuses to start if it is missing.

**Measured:** 6.4 s median from `compose up` until `/ready` returns 200.

**Limit found in testing.** The app's host port is fixed. A second copy of the app cannot bind the same port, so `--scale app=4` fails. Kubernetes has no such limit.

## Stage 3: Kubernetes

Kubernetes runs the app as two replicas behind one Service, with the database in a Pod inside the cluster. The YAML files in `k8s/` describe all of it.

**The objects:**

- **Deployment `notice-board`**: two replicas of the app from the `notice-board:1.1` image. Its probes and resource limits are set in `k8s/app.yaml`.
- **Service `notice-board`**: type NodePort. It forwards port 80 to the app's port 3000, and sends traffic only to Pods that pass the readiness probe.
- **Deployment `postgres`**: one database Pod, with the strategy `Recreate`. Kubernetes stops the old Pod before it starts a new one, so two databases never write the same files.
- **PersistentVolumeClaim `postgres-data`**: 1 GiB of storage for the database. It stays when the database Pod is replaced.
- **ConfigMap and Secret**: the settings and the password, read into the app as environment variables.

**Probes:** the liveness probe on `/health` restarts an app whose process has hung. The readiness probe on `/ready` removes a Pod from the Service while the database is unreachable.

**Image without a registry.** `imagePullPolicy: IfNotPresent` tells Kubernetes to use the image already loaded into minikube, so no registry is needed.

**Results from testing:**

- **Deploy until both app Pods are ready:** 12.0 s median over three runs.
- **Self-healing:** deleting one app Pod gave a replacement, and two ready Pods, in 6.2 s.
- **Scaling:** `kubectl scale deployment notice-board --replicas=4` gave four ready Pods in 1.8 s.
- **Killing the app process:** the container restarted, but each restart waited longer than the last. This is the crash-loop back-off, a Kubernetes delay that grows after repeated crashes.

**What the Service does:** Pods have changing addresses. The Service keeps one stable address and spreads requests across the ready Pods, so a browser never needs to know which Pod answered. The footer's server name shows which Pod answered.

## Stage 4: hybrid

The app runs on Kubernetes, using the same image as Stage 2. Its database runs on the Stage 1 VM. No application code changed. Only the configuration did.

**What changed:**

- `k8s/config-hybrid.yaml` sets `DB_HOST` to `192.168.117.10`, the VM's fixed address. The other settings stay the same.
- The in-cluster `postgres` Deployment and Service were deleted, so the app cannot use a database by mistake.
- On the VM, PostgreSQL listens on the host-only network. `pg_hba.conf` allows only the user `notice`, for the `notices` database, from `192.168.117.0/24`, with a password.

**Why each part is placed where it is:**

- **The app on Kubernetes** keeps no data, so Pods can be deleted, replaced or multiplied freely.
- **The database on the VM** holds all the data. It has a fixed address and its own disk, which do not depend on any Pod.
- **The image** is the one built in Stage 2, so the same tested artefact runs in both places.

**The test:** a notice posted through the Kubernetes Service returned 201. It appeared in the VM's database. After the app Pods were deleted and replaced, both notices were still there, one posted through Kubernetes and an older one from 12 December. The VM API showed the same two.

**The path a request takes:** browser to the Service, Service to an app Pod, Pod to `192.168.117.10:5432` on the VM. The database connection has its own timeout, so a slow or missing VM shows up as a failed `/ready` check rather than a hang.

## Measurements

The full results and method are in `docs/measurements.md`. Timings are medians of three runs unless the cell says otherwise. The VM and hybrid columns are empty until the VM can be measured.

| Measure | Containers (Stage 2) | Kubernetes (Stage 3) | VM (Stage 1) | Hybrid (Stage 4) |
| --- | --- | --- | --- | --- |
| Start until the app is ready | 6.4 s | 12.0 s (apply until 2 Pods ready) | not measured | not measured |
| Disk used | App image 258 MB, database image 667 MB, data 47 MB | 3.9 GB for the minikube volume, which holds the whole cluster | not measured | not measured |
| Idle memory | App 21.6 MiB, database 24.2 MiB (one sample) | 1.04 GiB for the minikube container (one sample) | not measured | not measured |
| App process killed | Back to 200 in 2.2 s and 2.3 s; one run unexplained (91 s) | Ready again in 2.9 s, 14.1 s and 30.4 s (back-off grows) | not measured | not measured |
| Four copies | Fails: the fixed host port allows one app container | One command, `--scale` to 4 in 1.8 s | not measured | not measured |

What the numbers say so far:

- The two start times measure different steps: `compose up` for Compose, and `kubectl apply` until ready for Kubernetes. They are not directly comparable.
- Compose restarts a killed app quickly, but Kubernetes slows each restart after repeated crashes.
- Kubernetes scales with one command, while the Compose setup needs a change to its port mapping first.
- The minikube cluster has 16 CPUs and about 12 GB, not the 2 CPUs and 4 GB in the plan. Its numbers describe this larger cluster.

## Commands

Run the laptop commands in PowerShell from the project folder. Run the VM commands in the VM's Ubuntu terminal.

**Containers (Stage 2), on the laptop**

```powershell
docker compose up --build -d      # build the image and start both containers in the background
docker compose ps                 # status of the app and database containers
docker compose logs -f app        # follow the app's log (Ctrl+C to stop)
docker compose down               # stop and remove the containers; the data volume is kept
docker compose down -v            # also deletes the volume: the notices are lost
docker images                     # list the images on this machine
docker system df                  # how much disk Docker uses
```

**Kubernetes (Stage 3 and 4), on the laptop**

```powershell
minikube start --driver=docker --memory=4096 --cpus=2   # start the cluster
minikube image load notice-board:1.1                    # copy the local image into the cluster
kubectl apply -f k8s/app.yaml                            # create or update objects from a file
kubectl get pods -l app=notice-board -o wide             # the app Pods and the node they run on
kubectl rollout status deployment/notice-board           # wait until the Deployment is ready
kubectl describe pod <pod-name>                          # events and probe results: check here first when a Pod is stuck
kubectl logs <pod-name>                                  # the app's log for one Pod
kubectl delete pod <pod-name>                            # test self-healing: a replacement appears
kubectl scale deployment notice-board --replicas=4       # scaling: four copies
kubectl rollout restart deployment/notice-board          # restart Pods after a config change
kubectl get deploy,svc,pvc,configmap,secret              # list the main objects
minikube service notice-board --url                      # local address for the Service; keep this terminal open
```

**The VM (Stage 1 and the database in Stage 4), in Ubuntu**

```bash
sudo systemctl status noticeboard          # is the app running?
sudo systemctl restart noticeboard        # restart the app after a change
sudo journalctl -u noticeboard -n 20      # the app's last 20 log lines
sudo nginx -t && sudo systemctl reload nginx   # check and reload the Nginx config
sudo ss -ltn                              # which ports are listening
ip -4 a                                   # the VM's addresses
psql -h localhost -U notice -d notices -c "SELECT * FROM notices;"   # read the notices
```

**Checks from the laptop**

```powershell
Test-NetConnection 192.168.117.10 -Port 5432   # can the laptop reach the database port?
Test-NetConnection 192.168.117.10 -Port 80     # can it reach the Nginx port?
curl.exe http://localhost:8088/ready           # does the app see its database? (use your APP_PORT)
```

## Troubleshooting

Check the cause in the order of the table, from the simplest. Each row is a problem that was seen in this project or is listed in the README.

| Problem | Likely cause | What to check |
| --- | --- | --- |
| Nginx shows 502 Bad Gateway | The app is not running on port 3000 | `sudo journalctl -u noticeboard -n 20`, then `sudo systemctl restart noticeboard` |
| `/ready` returns 503 | The database is stopped, unreachable, or has a different password | `pg_isready` on the database, then `DB_HOST` and `DB_PASSWORD` |
| Pods stay 0/1 ready | The readiness probe fails, usually because the database is unreachable | `kubectl describe pod <pod-name>` for probe events, then `kubectl logs <pod-name>` |
| Docker error about `dockerDesktopLinuxEngine` | Docker Desktop is not running, for example after a laptop restart | Start Docker Desktop and wait until it reports running |
| `minikube status` reports a missing container | The cluster is stopped | `minikube start` |
| `Set DB_PASSWORD in .env` when running Compose | The `.env` file is missing or has no password | Copy `.env.example` to `.env` and set a password |
| `Bind ... port is already allocated` | Another container or program uses the fixed host port | `docker ps`, then stop the other user of the port. Compose cannot run four app copies on one port |
| The VM has no IPv4 address, or is unreachable | The VM is powered off, or its network adapters are wrong | Power the VM on, then `ip -4 a`. The adapters should be NAT and Host-only |
| The VM shows an old page after an update | The new files were not copied, or the build was not run again | Copy the archive again, then `npm run build` on the VM |
| Pods restart again and again | A crash loop: the app exits on start, and the back-off delay grows | `kubectl logs <pod-name> --previous`, then `kubectl describe pod <pod-name>` |
| Notices are gone after a restart | The data volume was deleted with `docker compose down -v` | Nothing can be recovered from that volume. Restore from a backup if one exists |

**Sources for this guide:** the project's own files (`README.md`, `PLAN.md`, `vm/INSTALL.md`, `compose.yaml`, the `k8s/` YAML and the server code), `docs/measurements.md`, and the team's test runs on 2026-12-21. No outside web pages were consulted.
