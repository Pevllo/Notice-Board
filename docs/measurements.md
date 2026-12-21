# Measurements

Measured by the team on the development laptop (Windows 11 Pro, Docker Desktop 29.9.2, minikube v1.39.0,
kubectl v1.36.1). Date: 2026-12-21.

Each timing is taken three times and the median is reported, as in the course brief. Values that were not
measured are marked as such.

## Status

| Model | Status |
|---|---|
| Containers | Measured |
| Kubernetes | Measured, except the four-copies row, which uses the scale test below |
| VM | Not measured. The VM at `192.168.117.10` was not reachable when checked |
| Hybrid | Not measured. It depends on the VM |

## Containers (Stage 2)

Setup: `docker compose` stack from `compose.yaml`, image `notice-board:1.1` already built, data volume kept.

| Measure | Result | Notes |
|---|---|---|
| Start time, until `/ready` returns 200 | **6.4 s median** (5.5, 6.4, 6.4 s) | `docker compose down`, then `docker compose up -d`, then poll `/ready` |
| Disk space | App image 258 MB, `postgres:16` image 667 MB, database volume 47 MB | Image sizes from `docker images`; volume from `du` |
| Idle memory, about 5 min | App 21.6 MiB, database 24.2 MiB, CPU about 0% | One sample, single run. The app had restarted about 5 min before the sample |
| App process stopped (`docker compose exec app kill 1`) | Run 1: down after 1.8 s, back to 200 after 2.2 s. Run 2: down after 1.8 s, back to 200 after 2.3 s | Restart policy `unless-stopped` restarted the container each time |
| App process stopped, run 3 | Anomalous. No non-200 seen in the first 15 s, then 200 after 91.4 s | Not explained. Repeat before reporting |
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

## Virtual machine (Stage 1) and hybrid (Stage 4)

Not measured. The VM at `192.168.117.10` did not accept connections on port 5432 when checked. Start the VM and
confirm it is reachable, then take the VM timings: VM power-on to `/ready` 200, `free -m` idle memory, disk of the
virtual disk file, and `systemctl kill noticeboard` behaviour. The hybrid timings follow the same steps once the
cluster can reach the VM.

## Open items before this table is complete

- VM: start the VM and confirm `192.168.117.10:5432` is reachable, then measure the VM stage.
- Hybrid: measure after the VM is reachable from the cluster.
- Containers: repeat the anomalous run 3 of the app-kill test.
- Repeat the single-sample idle-memory and self-healing and scaling runs if you want medians for those rows.
- Decide whether to recreate the minikube cluster with the plan's 4 GB and 2 CPUs, or report these numbers as the actual setup.
