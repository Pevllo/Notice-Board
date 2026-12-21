# Project proposal: Course Notice Board

CET 322 Introduction to Cloud Computing, course project D1. Track B (Education).

## Team and roles

| Member | Role | Main responsibility |
|---|---|---|
| Pavlly | Team lead | Repository, TA contact, Stage 4 coordination, report and demo |
| Khaled | VM engineer | Stage 1 virtual machine and the database VM for Stage 4 |
| Amr | Application developer | Express API, React page, database script; demo and video |
| Fares | Container engineer | Stage 2: Dockerfile, images, Compose network and volume |
| Mohammed | Kubernetes engineer | Stage 3: cluster, Deployment, Service, scaling and self-healing |

Every member can explain the whole system. Each member commits their own part from their own GitHub account.

## Track and problem

- **Track:** B, Education. Suggested project: course notice board.
- **Problem:** course announcements get lost across chat groups. Instructors have no single place to post them, and students have no single place to read them.
- **Users:** CET 322 instructors (post notices) and students (read notices).
- **Scope:** one page with a list of notices (newest first), a form to post a notice (course, title, message, author), and a footer showing which server answered and the app version. Login, editing, uploads and search are out of scope. Notices are invented, and no real student data is used.

## The two components

1. **Application:** a Node.js server (Express) that serves a React page and a JSON API. It stores nothing itself.
2. **Database:** PostgreSQL 16. It holds every notice, so it needs stable storage.

## Architecture sketch

```
Browser -> Node.js app (React page + /api) -> PostgreSQL

Stage 1: app and database on one Ubuntu VM behind Nginx
Stage 2: app and database as two containers on one Docker network
Stage 3: app as a 2-replica Kubernetes Deployment with a Service;
         database as a Pod with a volume
Stage 4: app on Kubernetes, database on the Stage 1 VM (192.168.117.10)
```

## Schedule

| Week | Goal |
|---|---|
| 9 | Proposal approved, repository created |
| 10 | Stage 1 (VM) and Stage 2 (containers) working |
| 11 | Stage 3 (Kubernetes) with self-healing and scaling |
| 12 | Stage 4 (hybrid) and measurements |
| 13 | Report, README, video, demo |

## Teaching assistant approval

Approved by: ______________________   Date: ______________

Comments: ____________________________________________________
