# TaskFlow — Multi-Container DevOps Project

A pipeline-themed task manager, deployed as three Docker containers
(Nginx frontend, Node.js/Express backend, MySQL database) on AWS EC2,
with a Jenkins CI/CD pipeline that builds, tests, and deploys on every
push to GitHub.

## 1. Architecture

```
Developer ── git push ──▶ GitHub Repo
                              │
                              ▼
                    Jenkins CI/CD Pipeline
              (runs on the EC2 instance itself)
     1. Checkout  2. npm install  3. npm test
     4. docker build (frontend+backend)
     5. docker push → Docker Hub
     6. docker compose pull + up -d
                              │
                              ▼
                    EC2 Instance (Docker Engine)
   ┌─────────────────────────────────────────────┐
   │  frontend (Nginx :80)  ──▶ /api/* ──▶ backend (Node :5000) ──▶ mysql (:3306) │
   │                                                    │            │
   │                                          mysql_data Docker volume            │
   └─────────────────────────────────────────────┘
                              │
                              ▼
                    User's browser via EC2 Public/Elastic IP
```

Only ports **80** (app) and **8080** (Jenkins) and **22** (SSH) are open
to the internet. MySQL is only reachable from the backend container, on
the internal Docker network — never exposed publicly.

## 2. Folder structure

```
taskflow-devops/
├── frontend/
│   ├── index.html          # UI markup
│   ├── style.css           # Design (dark pipeline theme)
│   ├── app.js               # Talks to backend via /api
│   ├── nginx.conf           # Serves static files + reverse-proxies /api
│   └── Dockerfile
├── backend/
│   ├── server.js            # Express REST API
│   ├── db.js                 # MySQL connection pool + retry logic
│   ├── test.js                # Smoke test used by Jenkins "Run Tests"
│   ├── package.json
│   └── Dockerfile
├── mysql/
│   └── init.sql              # Schema + sample data, auto-run on first boot
├── docker-compose.yml         # Orchestrates all 3 containers
├── Jenkinsfile                 # CI/CD pipeline definition
├── .env.example                 # Template for secrets (copy to .env on server)
└── README.md
```

## 3. Technologies used

- **Frontend:** HTML/CSS/JavaScript, served by Nginx
- **Backend:** Node.js 18, Express, mysql2
- **Database:** MySQL 8.0
- **Containerization:** Docker, Docker Compose
- **CI/CD:** Jenkins (declarative pipeline)
- **Registry:** Docker Hub
- **Hosting:** AWS EC2 (Ubuntu 22.04)
- **Source control:** Git + GitHub

## 4. Prerequisites

- A Windows laptop (git will be installed as part of this guide)
- An AWS account (already created ✅)
- A GitHub account (already created ✅)
- A free [Docker Hub](https://hub.docker.com) account (create one — it's free)

## 5. Local setup on Windows

1. Install **Git for Windows**: https://git-scm.com/download/win — run the
   installer, accept all defaults, this also gives you "Git Bash".
2. Install **VS Code** (recommended, optional): https://code.visualstudio.com
3. Verify Git installed — open **Git Bash** or **PowerShell** and run:
   ```
   git --version
   ```
4. Configure Git identity (one-time):
   ```
   git config --global user.name "Your Name"
   git config --global user.email "you@example.com"
   ```

## 6. Push this project to GitHub

1. On GitHub.com, click **New repository** → name it `taskflow-devops` →
   keep it **Public** (or Private) → **do not** initialize with a README →
   **Create repository**.
2. In a terminal, inside this project folder:
   ```
   git init
   git add .
   git commit -m "Initial commit: TaskFlow app + Docker + Jenkins pipeline"
   git branch -M main
   git remote add origin https://github.com/<your-username>/taskflow-devops.git
   git push -u origin main
   ```
   GitHub will prompt you to sign in (a browser window opens) — approve it.

## 7. Launch the EC2 instance

1. AWS Console → **EC2** → **Launch instance**.
2. Name: `taskflow-server`.
3. AMI: **Ubuntu Server 22.04 LTS**.
4. Instance type: **t2.medium** or larger (t2.micro is too small to run
   Jenkins + Docker + MySQL comfortably — t2.micro will work but may be slow;
   use t2.medium if it's within free-tier/budget, otherwise t2.small minimum).
5. Key pair: **Create new key pair** → name it `taskflow-key` → RSA →
   `.pem` format → **download it** (you cannot re-download later).
6. Network settings → **Edit** → Security group → add these **inbound rules**:
   | Type       | Port | Source              |
   |------------|------|----------------------|
   | SSH        | 22   | My IP (safer) or 0.0.0.0/0 |
   | HTTP       | 80   | 0.0.0.0/0            |
   | Custom TCP | 8080 | 0.0.0.0/0 (Jenkins)  |
7. Storage: 20 GB (default 8 GB is tight for Docker images).
8. **Launch instance**.
9. (Recommended) Allocate an **Elastic IP** (EC2 → Elastic IPs → Allocate)
   and **associate** it with this instance, so the IP never changes.

## 8. Connect to the EC2 instance

On Windows, open **PowerShell** in the folder where you downloaded the
`.pem` key:
```
icacls taskflow-key.pem /inheritance:r
icacls taskflow-key.pem /grant:r "$($env:USERNAME):(R)"
ssh -i taskflow-key.pem ubuntu@<EC2_PUBLIC_IP>
```
Type `yes` when asked about the host fingerprint.

## 9. Install Docker, Docker Compose, and Jenkins on EC2

Run these commands **on the EC2 instance** (after SSH-ing in):

```bash
# Update packages
sudo apt update && sudo apt upgrade -y

# ---- Install Docker ----
sudo apt install -y ca-certificates curl gnupg
sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
sudo chmod a+r /etc/apt/keyrings/docker.gpg
echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
  $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | \
  sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin

# Allow running docker without sudo
sudo usermod -aG docker ubuntu
sudo usermod -aG docker $USER

# ---- Install Jenkins (needs Java) ----
sudo apt install -y fontconfig openjdk-17-jre
curl -fsSL https://pkg.jenkins.io/debian-stable/jenkins.io-2023.key | sudo tee \
  /usr/share/keyrings/jenkins-keyring.asc > /dev/null
echo "deb [signed-by=/usr/share/keyrings/jenkins-keyring.asc]" \
  "https://pkg.jenkins.io/debian-stable binary/" | sudo tee \
  /etc/apt/sources.list.d/jenkins.list > /dev/null
sudo apt update
sudo apt install -y jenkins

# Let Jenkins use Docker
sudo usermod -aG docker jenkins
sudo systemctl restart docker
sudo systemctl enable jenkins
sudo systemctl start jenkins

# IMPORTANT: log out and back in (or reboot) so group membership takes effect
exit
```
Reconnect with `ssh -i taskflow-key.pem ubuntu@<EC2_PUBLIC_IP>` and verify:
```
docker --version
docker compose version
sudo systemctl status jenkins
```

## 10. Initial Jenkins setup

1. In your browser: `http://<EC2_PUBLIC_IP>:8080`
2. Get the unlock password (run on EC2):
   ```
   sudo cat /var/lib/jenkins/secrets/initialAdminPassword
   ```
3. Paste it into the browser → **Install suggested plugins** → create your
   admin user.
4. Jenkins → **Manage Jenkins** → **Plugins** → Available → install:
   - **Docker Pipeline**
   - **GitHub Integration**
   - (Optional, only if deploying to a *separate* server) **SSH Agent**

## 11. Add Docker Hub credentials to Jenkins

1. Jenkins → **Manage Jenkins** → **Credentials** → **(global)** →
   **Add Credentials**.
2. Kind: **Username with password**.
3. Username/Password: your Docker Hub username and password (or an
   [access token](https://hub.docker.com/settings/security) — safer).
4. **ID**: `dockerhub-creds` (must match the Jenkinsfile exactly).

## 12. Create the one-time `.env` file on the server

The pipeline's Deploy stage expects a `.env` file to already exist at
`/home/ubuntu/taskflow-devops/.env` (it's never stored in Git for
security). Create it once, manually:
```bash
mkdir -p /home/ubuntu/taskflow-devops
nano /home/ubuntu/taskflow-devops/.env
```
Paste (edit the passwords!):
```
MYSQL_ROOT_PASSWORD=SomeStrongRootPassword!23
MYSQL_DATABASE=taskflow_db
MYSQL_USER=taskflow_user
MYSQL_PASSWORD=SomeStrongUserPassword!23
DOCKERHUB_USERNAME=<your-dockerhub-username>
IMAGE_TAG=latest
```
Save (`Ctrl+O`, `Enter`, `Ctrl+X`).

## 13. Create the Jenkins pipeline job

1. Jenkins dashboard → **New Item** → name `taskflow-pipeline` →
   **Pipeline** → OK.
2. **Build Triggers** → check **GitHub hook trigger for GITScm polling**.
3. **Pipeline** section → Definition: **Pipeline script from SCM** → SCM:
   **Git** → Repository URL: `https://github.com/<your-username>/taskflow-devops.git`
   → Branch: `*/main`.
4. Save.

## 14. Configure the GitHub webhook (auto-trigger on push)

1. GitHub repo → **Settings** → **Webhooks** → **Add webhook**.
2. Payload URL: `http://<EC2_PUBLIC_IP>:8080/github-webhook/`
3. Content type: `application/json`.
4. Trigger: **Just the push event**.
5. **Add webhook**.

## 15. Run the pipeline

- Push any change to `main`, or trigger manually: Jenkins job →
  **Build Now**.
- Watch progress: **Build #N** → **Console Output**.

## 16. Verify the deployment

```bash
docker ps                      # all 3 containers "Up" and healthy
docker compose ps               # same, via compose
docker compose logs backend -f   # check backend connected to MySQL
```
Open `http://<EC2_PUBLIC_IP>` in a browser — the TaskFlow UI should load,
the green dot near the top-right should say "API connected", and tasks
should load.

**Data persistence check:** run `docker compose restart mysql`, refresh
the app — your tasks should still be there (thanks to the `mysql_data`
Docker volume).

## 17. Environment variables reference

| Variable | Used by | Purpose |
|---|---|---|
| `MYSQL_ROOT_PASSWORD` | mysql | Root password for the MySQL container |
| `MYSQL_DATABASE` | mysql, backend | Database name (`taskflow_db`) |
| `MYSQL_USER` / `MYSQL_PASSWORD` | mysql, backend | App-level DB credentials |
| `DOCKERHUB_USERNAME` | docker-compose, Jenkinsfile | Which Docker Hub account images are pushed to / pulled from |
| `IMAGE_TAG` | docker-compose, Jenkinsfile | Image tag to deploy (Jenkins uses the build number; `latest` locally) |

## 18. Screenshots to capture (for your submission)

- [ ] GitHub repository page
- [ ] Jenkins dashboard
- [ ] A successful Jenkins pipeline run (all green stages)
- [ ] Docker Hub repository showing pushed images
- [ ] `docker ps` output on EC2 (all containers running)
- [ ] `docker compose ps` output
- [ ] The app running in a browser (`http://<EC2_PUBLIC_IP>`)
- [ ] `docker exec -it taskflow-mysql mysql -u root -p` showing the `tasks` table

## 19. Common issues & fixes

| Problem | Fix |
|---|---|
| `docker: permission denied` | You weren't re-logged-in after `usermod -aG docker`. Log out/in or reboot. |
| Jenkins build can't run `docker` | `sudo usermod -aG docker jenkins` then `sudo systemctl restart jenkins`. |
| Backend keeps restarting | Check `docker compose logs backend` — usually a wrong `.env` DB password, or MySQL not healthy yet (the app retries automatically for ~45s). |
| Webhook not triggering builds | Check GitHub → Settings → Webhooks → Recent Deliveries for the error; make sure port 8080 is open in the Security Group. |
| App loads but tasks don't appear | Check `/api/health` directly: `http://<EC2_PUBLIC_IP>/api/health` |

## 20. Optional enhancements (future work)

- Push build artifacts/screenshots to an S3 bucket.
- Send container logs to CloudWatch via the CloudWatch agent.
- Attach an IAM role to the EC2 instance instead of hardcoding AWS keys anywhere.
- Split Jenkins onto its own EC2 instance and deploy to a separate app
  server over SSH (see the commented block in `Jenkinsfile`).
- Add HTTPS via an Application Load Balancer + ACM certificate, or Certbot + a domain name.
