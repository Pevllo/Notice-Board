# D6: backup video script (about 3 minutes)

Record with the Windows Snipping Tool (`Win+Shift+S`, then the video button) or OBS. Do not show `.env`,
`secret.yaml` or a password being typed.

**Before recording:** VM on, Docker Desktop on, `minikube start` done, image loaded, Secret created.
Run the commands from the project folder.

| Time | Model | Show | Say |
|---|---|---|---|
| 0:00 to 0:15 | Intro | The page | "One notice board, deployed four ways." |
| 0:15 to 0:55 | 1. VM | VM window; `systemctl status noticeboard nginx postgresql`; browser at `http://192.168.117.10` | "Nginx forwards to a systemd service; PostgreSQL is on the same VM." |
| 0:55 to 1:35 | 2. Containers | `docker compose up -d`; `docker compose ps`; post a notice; `docker compose down`; `up -d`; reload | "Two containers on one network. The volume keeps the data." |
| 1:35 to 2:20 | 3. Kubernetes | `kubectl apply -f k8s/config-stage3.yaml -f k8s/postgres.yaml -f k8s/app.yaml`; `kubectl rollout restart deployment/notice-board`; `kubectl get pods`; delete a Pod; `kubectl scale deployment notice-board --replicas=4` | "A deleted Pod is replaced, and one command scales." |
| 2:20 to 3:00 | 4. Hybrid | `kubectl delete deployment/postgres service/postgres`; `kubectl apply -f k8s/config-hybrid.yaml`; `kubectl rollout restart deployment/notice-board`; post a notice; `psql` query on the VM; `kubectl delete pod -l app=notice-board`; reload | "The same image, with the database on the VM. The data survives." |

Cut the waiting time when editing. To open the page in stages 3 and 4, run `minikube service notice-board --url`
in a second terminal and keep it open.
