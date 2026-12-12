# Course Notice Board: Build Plan

CET 322 course project, Track B (Education). One small service, deployed four ways.

**How to use this plan:** build the tasks in Section 6 in order. Do not start a task until the previous one passes its "Done when" checks. Keep to the scope in Section 2, because extra features earn no marks.

## 1. Before you start

Checked on the development laptop on 2026-12-12:

| Item | Found | Action |
|---|---|---|
| Node.js | v24.16.0 | None |
| Docker | 29.9.2 | Start Docker Desktop before use |
| minikube | v1.39.0 | None |
| kubectl | Installed with Docker Desktop | None |
| RAM, CPU | 23.7 GB, 16 logical CPUs | Enough to run the VM and the cluster together |
| Free disk | 86 GB on C: | Enough |
| VirtualBox | **Not found.** VMware Workstation 17.6.4 is installed | See decision 1 |
| Git | Own repository in this project folder | Done |

### Decisions for the team

1. **Hypervisor.** The team uses VMware Workstation. The brief names VirtualBox, so **get the teaching assistant's agreement**. The VM's fixed host-only address is `192.168.117.10`; the steps actually used are in `vm/INSTALL.md`.
2. **Git.** Done: the project has its own repository, on branch `main`.
3. **Folder.** Decided: the project stays in the OneDrive `NOTICE_BOARD` folder. If installs are slow or files are locked, pause OneDrive syncing while working. Push to GitHub regularly.

## 2. Scope

**Problem:** course announcements get lost across chat groups. Instructors need one place to post them, and students need one place to read them.

**The app is one page with:**

- a list of notices, newest first
- a form to post a notice (course, title, message, author)
- a footer showing which server answered and the app version

**Not included:** login, editing, file uploads, search, TypeScript, Redux or a UI library. Use invented names and notices only.

## 3. Architecture

```
Browser -> Node.js app (React files + /api) -> PostgreSQL
```

There are two components: the app and the database. React is compiled to static files that Express serves, so the app is a single image.

| Stage | App runs on | Database runs on | Opened through |
|---|---|---|---|
| 1. VM | Ubuntu VM, systemd service | Same VM | Nginx, port 80 |
| 2. Containers | Docker container | Docker container + volume | `localhost:8080` |
| 3. Kubernetes | Deployment, 2 replicas | Pod + PersistentVolumeClaim | Service (NodePort) |
| 4. Hybrid | Same Deployment and image | VM from Stage 1 | Service (NodePort) |

### Hybrid design

```
Windows laptop
+----------------------------+        +--------------------------+
| minikube (Kubernetes)      |        | VMware VM (Ubuntu 24.04) |
|                            |        |                          |
|  Service -> app Pod 1 -----+--5432->|  PostgreSQL              |
|          -> app Pod 2 -----+------->|  192.168.117.10           |
+----------------------------+        +--------------------------+
```

- **App on Kubernetes:** it stores nothing itself, so Pods can be replaced or multiplied freely.
- **Database on the VM:** it holds the data, so it needs a stable address and disk that do not depend on Pods.
- **Container image:** the same tested image runs in Stages 2, 3 and 4.

### Versions

| Component | Version |
|---|---|
| Ubuntu Server | 24.04 LTS |
| Node.js | 24 on the VM and in the image |
| PostgreSQL | 16 everywhere (the version in Ubuntu 24.04) |
| Express, React, Vite, `pg` | Current stable, locked by `package-lock.json` |

## 4. Application contract

### Endpoints

| Method and path | Purpose | Response |
|---|---|---|
| `GET /` | React page | HTML |
| `GET /api/notices` | List notices, newest first | 200, array |
| `POST /api/notices` | Create a notice | 201 with the notice, or 400 if invalid |
| `GET /api/info` | Server name and version | `{ "server": "...", "version": "..." }` |
| `GET /health` | Is the process alive? Does not touch the database | 200 |
| `GET /ready` | Can the app reach the database? | 200 or 503 |

The two checks are separate on purpose. If the liveness check depended on the database, a database outage would make Kubernetes restart healthy Pods repeatedly.

### Table (`db/init.sql`)

| Column | Type |
|---|---|
| `id` | `INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY` |
| `course` | `VARCHAR(20) NOT NULL` |
| `title` | `VARCHAR(120) NOT NULL` |
| `body` | `TEXT NOT NULL` |
| `author` | `VARCHAR(60) NOT NULL` |
| `created_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` |

The app does not create the table. Two replicas starting together could both try. Each stage loads `init.sql` once instead.

### Environment variables

| Variable | Example |
|---|---|
| `PORT` | `3000` |
| `APP_VERSION` | `1.0` |
| `DB_HOST` | `localhost`, `db`, `postgres` or the VM's IP address |
| `DB_PORT` | `5432` |
| `DB_NAME` | `notices` |
| `DB_USER` | `notice` |
| `DB_PASSWORD` | Never committed |

### Server rules

- Use parameterised SQL queries.
- Validate required fields and lengths on the server.
- Handle errors from idle database connections, so a database outage does not crash the app.
- On `SIGTERM`, finish current requests, close the pool and exit.
- Send `Connection: close` on `/api/info`, so repeated calls can reach different Pods.

## 5. Repository layout

```
notice-board/
  README.md
  .gitignore              node_modules, dist, .env, k8s/secret.yaml
  .env.example            placeholder values only
  compose.yaml
  app/
    Dockerfile
    .dockerignore
    server/               package.json, index.js, db.js
    client/               package.json, vite.config.js, index.html, src/
  db/init.sql
  vm/
    INSTALL.md            steps another person can repeat
    nginx-noticeboard.conf
    noticeboard.service
  k8s/
    app.yaml              Deployment + Service
    postgres.yaml         Stage 3 only: Deployment + Service + PVC
    config-stage3.yaml    DB_HOST = postgres
    config-hybrid.yaml    DB_HOST = VM IP address
    secret.example.yaml   placeholder values only
  docs/
    proposal.md
    measurements.md
    report-notes.md
    screenshots/
```

## 6. Build tasks

### Task 0: Repository and proposal (Week 9)

1. Settle the hypervisor decision in Section 1.
2. Done: repository created and `.gitignore` added.
3. Create the GitHub repository and invite every member.
4. Write the one-page proposal: team, roles, track, problem, users, two components and a sketch.

**Done when:** `git rev-parse --show-toplevel` prints the project folder, and the teaching assistant has approved the proposal.

### Task 1: Application (start of Week 10)

1. Write `db/init.sql`.
2. Build the Express server from the contract in Section 4.
3. Build the React page. In development, Vite forwards `/api` to port 3000.
4. Have Express serve the compiled React files.

**Done when:** a posted notice is still listed after the app restarts, an empty title returns 400, and stopping the database makes `/ready` return 503 while `/health` still returns 200.

### Task 2: Virtual machine (Week 10, 2 marks)

1. Create the VM: Ubuntu Server 24.04, 2 CPUs, 2 GB RAM, 20 GB disk.
2. Add two network adapters: **NAT** for internet access and **Host-only** for access from the laptop.
3. Give the host-only adapter a fixed address, for example `192.168.117.10`. Stage 4 depends on it not changing.
4. Install Nginx, PostgreSQL 16 and Node.js 24. Ubuntu's own Node.js package is older, so use the NodeSource repository.
5. Create the database and user, then load `init.sql` **as the app's user** so that it owns the table.
6. Run the app as a systemd service with `Restart=always`. Keep the password in a root-only environment file.
7. Configure Nginx to forward port 80 to port 3000.
8. Record every command in `vm/INSTALL.md`.

**Done when:** `http://192.168.117.10` opens in the laptop's browser, the service returns after a VM reboot, and another member has followed `INSTALL.md` successfully.

### Task 3: Containers (Week 10, 3 marks)

1. Write a two-stage Dockerfile: build React, then copy the result into a small Node.js 24 image. Run it as a non-root user and start Node directly, not through npm, so that it receives `SIGTERM`.
2. Write `compose.yaml` with services `app` and `db`, one network, one named volume, a database health check and `restart: unless-stopped`.
3. Mount `init.sql` into `/docker-entrypoint-initdb.d/`. It only runs when the volume is empty.

**Done when:** `docker compose up --build` serves the page on `localhost:8080`, and notices survive `docker compose down` followed by `docker compose up`. Never use `down -v` here, because it deletes the volume.

### Task 4: Kubernetes (Week 11, 4 marks)

1. Start the cluster: `minikube start --driver=docker --memory=4096 --cpus=2`.
2. Load the image: `minikube image load notice-board:1.0`. Set `imagePullPolicy: IfNotPresent` so Kubernetes uses it.
3. Create the Secret from the command line or from the uncommitted `secret.yaml`.
4. Load `init.sql` into a ConfigMap for the database Pod.
5. Deploy PostgreSQL with one replica and a PersistentVolumeClaim.
6. Deploy the app with **two replicas**, a liveness probe on `/health`, a readiness probe on `/ready`, and small CPU and memory requests.
7. Open the app with `minikube service notice-board --url` and keep that terminal open. Do not demonstrate with `kubectl port-forward`: it connects to one Pod and stops when that Pod is deleted.

**Done when:**

- `kubectl get pods` shows two app Pods ready.
- Repeated calls to `/api/info` show both Pod names.
- A Pod deleted with `kubectl delete pod <name>` is replaced.
- `kubectl scale deployment notice-board --replicas=4` gives four ready Pods.

**Also do this week:** test the Stage 4 network path, as the brief advises. Start a temporary Pod and check that it can reach port 5432 on the VM.

### Task 5: Hybrid (Week 12, 3 marks)

1. On the VM, set PostgreSQL's `listen_addresses` to include the host-only address.
2. In `pg_hba.conf`, allow only the app's user and database from `192.168.117.0/24`, with `scram-sha-256`. Apply the same limit in the firewall.
3. Delete the Stage 3 database Deployment, so the app cannot be using it by mistake.
4. Apply `config-hybrid.yaml`, then run `kubectl rollout restart deployment notice-board`. Pods do not pick up changed environment variables by themselves.
5. Draw the final diagram.

**Done when:** a notice posted through Kubernetes appears in a `psql` query on the VM, and all notices remain after every app Pod is deleted.

**If Pods cannot reach the VM, check in this order:**

1. The VM has the expected address: `ip a`.
2. PostgreSQL is listening on it: `ss -ltn`.
3. The laptop can connect: `Test-NetConnection 192.168.117.10 -Port 5432`.
4. The firewall and `pg_hba.conf` allow the source address shown in the PostgreSQL log.
5. If it still fails, agree with the teaching assistant to use the brief's accepted alternative: minikube inside the VM. That VM will need more CPU and memory.

### Task 6: Measurements (Week 12)

Use the same laptop for all four models, close other programs, take each timing **three times** and report the median. Save raw results in `docs/measurements.md`. Every number must be measured by the team.

| Measure | VM | Containers | Kubernetes | Hybrid |
|---|---|---|---|---|
| Start time, until `/ready` returns 200 | VM power-on | `docker compose up -d`, image already built | Apply YAML, cluster running | Apply YAML, cluster and VM running |
| Disk space | Virtual disk file | Images + volume | minikube's Docker volume | Cluster + virtual disk |
| Idle memory, after 5 minutes | `free -m` in the VM | `docker stats` | `docker stats` for the minikube container | Cluster + VM |
| App process stopped | `systemctl kill noticeboard` | `docker compose exec app kill 1` | `kubectl exec <pod> -- kill 1`, then delete a Pod | Same as Kubernetes |
| Four copies | Record steps and time | `--scale app=4`, and what blocks it | One `kubectl scale` command | Same as Kubernetes |

- Also record cold starts for `minikube start` and the VM boot. Without them, the Kubernetes and hybrid start times look better than they are.
- `docker stop` is a deliberate stop, so Docker will not restart that container. Use the command in the table to simulate a failure.
- A fixed host port prevents four Compose copies from starting. That is a useful finding for the report.
- The brief also mentions the effort to release a new version. Change a line of text, release it as version 1.1 and record the steps for each model.

### Task 7: Report, video and demo (Week 13)

- [ ] README: how to run each stage, tested by a member who did not write it
- [ ] Report: at most 8 pages, using the structure in Section 7.2 of the brief
- [ ] AI tools statement, plus credits for open-source software
- [ ] Contribution table and confidential peer evaluations
- [ ] Backup video: about 3 minutes, showing all four models
- [ ] Demo rehearsed within 10 minutes, with every member speaking or answering
- [ ] Self-healing rehearsed with a Pod chosen by someone else

## 7. Team split

| Role | Owns |
|---|---|
| Team lead | Task 0, repository, teaching assistant contact |
| Application developer | Task 1 |
| VM engineer | Task 2, database VM in Task 5 |
| Container engineer | Task 3 |
| Kubernetes engineer | Task 4 |
| Integration and measurement lead (6+ members) | Tasks 5 and 6 |
| Documentation and demo lead (7+ members) | Task 7 |

With five members, share Tasks 5 to 7, with the team lead coordinating Stage 4.

Repository history can affect individual marks. Each member should do, test and commit their own part from their own GitHub account, including work that AI helped write.

## 8. Questions everyone should be able to answer

- What does the hypervisor do?
- What is the difference between an image and a container?
- What replaced the deleted Pod, and what does the Service do?
- Why is the database on a VM, and how does the app find it?
- Why are there two health checks?
- What is the smallest version of this service that still works?

## 9. Working with Opus and Sonnet

Opus plans and reviews. Sonnet builds one task at a time. Example prompt for Sonnet:

> Read PLAN.md. Do Task 1 only. Stay within the scope in Section 2 and follow the contract in Section 4. Run every "Done when" check and show me the results. Then explain each file simply enough for my team to present it.

| Sonnet can do | The team must do |
|---|---|
| App code, Dockerfile, YAML and config files | Create the VM and install Ubuntu |
| Run and test Docker and minikube on the laptop | Choose and type the real passwords |
| Draft the README and report outline | Take the measurements and screenshots, and write the conclusions |
| Explain the code | Present it and answer questions |
