# Technical report: outline

Course brief, Section 7.2. Limit: 8 pages. Target: about 7.5 pages, leaving room for the figures.

| # | Section | Pages | Status |
|---|---|---|---|
| 1 | Problem and users | 0.5 | Drafting |
| 2 | System architecture (diagram) | 1 | Diagram from `PLAN.md` section 3 needs redrawing for the report |
| 3 | Stages 1 to 4 | 3.5 | Stages 2, 3 and 4 have content; Stage 1 needs the VM |
| 4 | Comparison (Table 7) | 1 | Partly filled from `docs/measurements.md`; VM and hybrid rows open |
| 5 | Problems encountered and how they were resolved | 0.5 | Notes to collect |
| 6 | Individual contributions, references, AI tools statement | 0.5 | Needs team input |

## 1. Problem and users (half a page)

- Course announcements get lost across chat groups. Instructors need one place to post them; students need one place to read them.
- Users: CET 322 instructors and students (Track B, Education).
- Scope: one page with a notice list, a post form and a footer showing the answering server and version. Login, editing, uploads and search are out of scope.

## 2. System architecture (one page, with diagram)

- Diagram: browser -> Node.js app (React files + `/api`) -> PostgreSQL, then the four deployment models.
- Hybrid diagram from `PLAN.md`: Kubernetes app Pods on the laptop, database on the VM at `192.168.117.10`.
- Two components: the app (stateless) and the database (stateful). Explain why each is placed where it is.

## 3. Stages 1 to 4 (about 3.5 pages)

For each stage: what was built, the main steps, and one screenshot as evidence.

### 3.1 Stage 1: virtual machine (0.75 page)
- Ubuntu 24.04 VM, Nginx in front of a systemd service, PostgreSQL 16 on the same VM.
- Evidence: `http://192.168.117.10` opens in the host browser; the steps in `vm/INSTALL.md`.
- Open: the VM has not been reachable recently. Take the screenshot and the reboot check before writing this section.
- Decision to mention: hypervisor (VMware Workstation, not VirtualBox as the brief names). Record the teaching assistant's agreement.

### 3.2 Stage 2: containers (0.75 page)
- Two-stage Dockerfile, non-root user, Node started directly so it receives `SIGTERM`.
- `compose.yaml`: `app` and `db` on one network, a named volume, a database health check, `restart: unless-stopped`.
- Evidence: cold start 6.4 s median; data kept across `down` and `up`.
- Limitation found: `--scale app=4` fails on the fixed host port (see section 4).

### 3.3 Stage 3: Kubernetes (1 page)
- Deployment with 2 replicas, Service, liveness probe on `/health`, readiness probe on `/ready`, PVC for PostgreSQL.
- Evidence: self-healing (6.2 s), scaling 2 to 4 (1.8 s), `/api/info` showing different Pod names.
- Note the crash-loop back-off when the app process is killed: recovery times grow with each restart.

### 3.4 Stage 4: hybrid (1 page)
- App on Kubernetes using the Stage 2 image; database on the Stage 1 VM; `config-hybrid.yaml` points `DB_HOST` at the VM.
- Evidence: a notice posted through Kubernetes appears in `psql` on the VM; notices survive deleting all app Pods.
- Open: needs the VM running. Do not write this section until the test passes.
- Mention the network path check (port 5432 from a temporary Pod).

## 4. Comparison (one page)

- Table 7 with the team's own measurements, from `docs/measurements.md`.
- Filled so far: Containers and Kubernetes for start time, disk and idle memory; the app-stop behaviour for both; scaling for both.
- Open: the VM and hybrid columns.
- Discussion points:
  - Start time: VM power-on will be much slower than 6.4 s (measure it). Kubernetes apply-to-ready (12.0 s) is slower than Compose (6.4 s) for the same app.
  - Failure: Compose restarts in about 2 s; Kubernetes restarts slow down with each crash (2 s to 25 s).
  - Scaling: Compose needs a change to the port mapping; Kubernetes is one `kubectl scale` command.
  - Measurement caveats: the minikube cluster has 16 CPUs and 12 GB, not the plan's 4 GB and 2 CPUs. Say so.

## 5. Problems encountered and how they were resolved (half a page)

Collect these during the work. Candidates from this project:
- Docker Desktop was not running when measurements began; started it manually.
- The existing minikube cluster ignored the plan's memory and CPU settings.
- The Compose app-kill test hung once (the loop waited for a failure it never saw); fixed with bounded polling.
- `bc` is not available in the shell used; switched to `awk`.
- Git Bash rewrote the volume path; fixed with `MSYS_NO_PATHCONV=1`.
- The VM was unreachable during the measurement session (open).

## 6. Individual contributions, references and AI tools (half a page)

- Contribution table: one row per member, with role from `PLAN.md` section 7 and the commits they own. Confidential peer evaluations go in the separate D7 statement, not in the report.
- References: course brief, Docker, Kubernetes, minikube, Nginx, Node.js and PostgreSQL documentation.
- AI tools statement: Claude was used to write code, configuration and documentation, as declared in `README.md`. Every member must be able to explain the submitted work.

## Figures to include

1. Architecture diagram (section 2)
2. Hybrid diagram (section 2)
3. Screenshot: Stage 1 page in the host browser (open)
4. Screenshot: `docker compose ps` and the page on `localhost:8088` (Stage 2)
5. Screenshot: `kubectl get pods` with two Pods, then after a deleted Pod is replaced (Stage 3)
6. Screenshot: `psql` query on the VM after posting through Kubernetes (Stage 4, open)

## Open before writing

- Start the VM and confirm `192.168.117.10:5432` is reachable.
- Decide the hypervisor question with the teaching assistant (VMware or VirtualBox).
- Confirm the team roster for section 6.
