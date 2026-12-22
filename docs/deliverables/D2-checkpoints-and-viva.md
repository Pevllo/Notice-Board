# D2 checkpoints and viva questions

## Checkpoints

| Week | Show the TA | Passed when |
|---|---|---|
| 10 | `http://192.168.117.10`; `docker compose ps`; restart the containers | Page opens from the VM; data survives the restart |
| 11 | `kubectl get pods`, `kubectl get svc`; delete a Pod | 2 replicas behind a Service; the Pod is replaced |
| 12 | Post a notice through Kubernetes; `psql` on the VM; delete the Pods | Data is on the VM and remains |

## Questions every member should answer

| Question | Short answer |
|---|---|
| What is the smallest version of this service that still works? | A page that lists notices and posts one, with one database table |
| What does the hypervisor do? | Runs virtual machines: it shares the laptop's CPU, memory, disk and network between the host and guests |
| Image or container? | An image is a read-only template; a container is a running instance of it |
| What replaced the deleted Pod? | The Deployment's ReplicaSet created a new Pod to keep the requested count |
| What does the Service do? | Gives one stable address and sends requests to the ready Pods |
| Why is the database on a VM? | It holds the data, so it needs a disk and an address that do not depend on Pods |
| How does the app find it? | `DB_HOST` in the ConfigMap is the VM's fixed address, 192.168.117.10, port 5432 |
| Why two health checks? | `/health` restarts a dead process; `/ready` stops traffic when the database is unreachable |
| Which model uses less idle memory, and why? | Containers (about 46 MiB, against 1.04 GiB for minikube and 1321 MB in the VM): the others also run a control plane or a whole operating system |
