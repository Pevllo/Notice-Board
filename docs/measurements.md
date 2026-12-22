# Measurements

Measured by the team on the development laptop (Windows 11 Pro, Docker Desktop 29.9.2, minikube v1.39.0,
kubectl v1.36.1). Date: 2026-12-21.

Each timing is taken three times and the median is reported, as in the course brief. Values that were not
measured are marked as such.

## Status

| Model | Status |
|---|---|
| Containers | Measured |
| Kubernetes | Measured |
| VM | Measured on 2026-12-22, except four copies (not attempted) |
| Hybrid | Measured on 2026-12-22 |

## Containers (Stage 2)

Setup: `docker compose` stack from `compose.yaml`, image `notice-board:1.1` already built, data volume kept.

| Measure | Result | Notes |
|---|---|---|
| Start time, until `/ready` returns 200 | **6.4 s median** (5.5, 6.4, 6.4 s) | `docker compose down`, then `docker compose up -d`, then poll `/ready` |
| Disk space | App image 258 MB, `postgres:16` image 667 MB, database volume 47 MB | Image sizes from `docker images`; volume from `du` |
| Idle memory, about 5 min | App 21.6 MiB, database 24.2 MiB, CPU about 0% | One sample, single run. The app had restarted about 5 min before the sample |
| App process stopped (`docker compose exec app kill 1`) | Run 1: down after 1.8 s, back to 200 after 2.2 s. Run 2: down after 1.8 s, back to 200 after 2.3 s | Restart policy `unless-stopped` restarted the container each time |
| App process stopped, run 3 | Anomalous. No non-200 seen in the first 15 s, then 200 after 91.4 s | Not explained. Repeat before reporting |
| App process stopped, repeat on 2026-12-22 | **200 again after 1.9 s median** (1.9, 1.9, 1.8 s); first failed request after 0.7 to 1.1 s | Three runs, `curl` polling `/ready` every 50 ms. Replaces the anomalous run |
| Data after `docker compose down` and `up -d` (2026-12-22) | Kept: 1 notice before, 1 after | Single run |
| Effort to run four copies | Fails. `docker compose up -d --scale app=4` returns `Bind for 127.0.0.1:8088 failed: port is already allocated` | The fixed host port allows one app container only |

The database volume size is from `du` in a `postgres:16` container. `docker system df` shows totals for the whole
Docker Desktop instance, so those totals are not used here.

## Kubernetes (Stage 3)

Setup: minikube cluster that already existed (16 CPUs, about 12 GB RAM, not the 4 GB and 2 CPUs in the plan,
which minikube would not change for an existing profile). Deployments applied from `k8s/`.

| Measure | Result | Notes |
|---|---|---|
| Cluster start | `minikube start` took **20.6 s** | Reused an existing profile, not a cold create |
| Apply until 2 app Pods ready | **12.0 s median** (7.1, 12.0, 12.1 s) | Delete, re-apply, then `kubectl rollout status` for both Deployments. The cause of the faster first run was not checked |
| Disk space | minikube volume **3.9 GB** | `du` in a `postgres:16` container on the `minikube` Docker volume. Includes the whole cluster, not only the app |
| Idle memory, about 5 min | minikube container **1.04 GiB** of 5.86 GiB | One sample of `docker stats`. The CPU reading (19%) is one snapshot and not used |
| Self-healing (delete one app Pod) | Deployment back to 2 ready after **6.2 s** | Single run |
| Scale 2 to 4 (`kubectl scale`) | 4 ready after **1.8 s** | Single run. Scaled back to 2 afterwards |
| App process stopped (`kubectl exec <pod> -- kill 1`) | Run 1: restarted after 2.2 s, ready after 2.9 s. Run 2: restarted after 12.8 s, ready after 14.1 s. Run 3: restarted after 25.6 s, ready after 30.4 s | The delay grows with each restart because of the kubelet's crash-loop back-off. Restart counts were 0, 1 and 2 before each run |
| Four copies | Scale to 4 in one command, 1.8 s | Same test as scaling above |

**Note on the app-stop rows:** Kubernetes waits longer before each restart. This is the crash-loop back-off, not
the app taking longer to start. The Docker Compose rows above restarted without this delay.

## Hybrid (Stage 4)

Setup: the Kubernetes app (same image as Stage 2, 2 replicas, `config-hybrid.yaml`) connected to the database on the
Stage 1 VM at `192.168.117.10`. The Stage 3 database Deployment was deleted. Minikube was the existing 16-CPU cluster.

| Measure | Result | Notes |
|---|---|---|
| Self-healing (delete all app Pods, until 2 ready) | **2.7 s median** (3.2, 2.5, 2.7 s) | Timed from `kubectl delete pod -l app=notice-board` until the Deployment shows 2 ready replicas, polled every 0.5 s. Run 1 of the same test was not timed precisely and is excluded from the median |
| Data after Pod deletion | Kept in all four runs. 2 notices before and after each run, and the notices from Kubernetes matched the VM's database each time | The data is in the VM's PostgreSQL, not in the Pods |

| Measure (2026-12-22) | Result | Notes |
|---|---|---|
| Start time, apply until 2 ready | **6.1 s median** (2.1, 6.1, 6.1 s) | VM and cluster already running |
| Disk space | minikube volume 4.0 GB + virtual disk 16.8 GB | |
| Idle memory, 5 min | minikube 1.16 GiB; VM 1321 MB | One sample each. The `vmware-vmx` process on the host used 5399 MB |
| App process stopped (`kill 1`) | Ready after 2.0, 14.3, 26.7 s | Crash-loop back-off, as in Stage 3 |
| Scale 2 to 4 | **1.7 s median** (6.0, 1.7, 1.7 s) | |

## Virtual machine (Stage 1)

| Measure (2026-12-22) | Result | Notes |
|---|---|---|
| Start time, power-on to `/ready` 200 | **32.8 s median** (30.1, 33.8, 32.8 s) | `vmrun stop soft`, then `vmrun start` |
| Disk space | 16.8 GB | Sum of the `.vmdk` files |
| Idle memory | 1321 MB used of 3863 MB | `free -m`, one sample |
| App stopped (`systemctl kill noticeboard`) | **3.4 s median** (3.43, 3.51, 3.40 s) | Includes `RestartSec=3` |
| Four copies | Not attempted | Needs four services on different ports and an Nginx upstream |
