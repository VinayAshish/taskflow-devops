# Multi Container App Deployment on AWS EC2 using Docker & Jenkins

## Deployed Link 
https://taskflow-devops-iu8m.vercel.app/

## TaskFlow

So basically TaskFlow is a task manager web app that I built to learn how multi-container deployments work with Docker, Jenkins and AWS. You can create tasks, edit them, delete them, mark them done — the usual stuff. But the main point of this project was getting the whole CI/CD pipeline working end to end.

The app has three parts — a frontend that runs on Nginx, a Node.js backend with Express for the API, and a MySQL database. Everything runs inside Docker containers and gets deployed to an EC2 instance through Jenkins whenever I push code to GitHub.

## How It Works

The flow is pretty straightforward:

1. I write code and push it to GitHub
2. Jenkins picks up the push and kicks off the pipeline
3. It installs the dependencies, runs the tests
4. Then it builds Docker images for the frontend and backend
5. Pushes those images to Docker Hub
6. Finally it pulls the latest images on the EC2 server and starts everything up with docker compose

So basically once the pipeline is set up, I just push code and everything else happens on its own.

## Architecture

```mermaid
flowchart TD
    Dev[Developer] -->|Code Push| GitHub[GitHub Repository]
    GitHub -->|Webhook triggers| Jenkins[Jenkins Pipeline]
    Jenkins -->|Checkout code| Stage1[Checkout + Install Dependencies]
    Stage1 -->|Run tests| Stage2[Test Stage]
    Stage2 -->|Build Docker images| Stage3[Build Images]
    Stage3 -->|Push images| DockerHub[Docker Hub]
    Stage3 -->|Deploy to EC2| EC2[AWS EC2 Instance]

    subgraph EC2Deployment[EC2 Deployment]
        EC2 --> FE["Frontend Container (Nginx)"]
        EC2 --> BE["Backend Container (Node.js/Express)"]
        EC2 --> DB["MySQL Container"]
    end

    User[End User] -->|Browser Request| FE
    FE -->|API Request| BE
    BE -->|Database Query| DB
    EC2 -->|Monitoring Alerts| SNS[AWS SNS]
    SNS --> Admin[Ops Team]
```

## What Each Part Does

### Frontend

The frontend is just static HTML, CSS and JavaScript served through Nginx. When you do something on the page like add a task or change its status, it sends requests to the backend API. Nginx also handles proxying the `/api` calls to the backend container.

### Backend

This is a Node.js + Express server that handles all the API stuff. It connects to MySQL and has endpoints for getting tasks, creating new ones, updating them, deleting them, and a health check endpoint so we can tell if the backend is running okay.

### Database

MySQL stores all the task data. It runs as its own container and the data persists through a Docker volume so you don't lose everything when a container restarts.

### Docker Setup

Each part of the app (frontend, backend, database) has its own container. Docker Compose ties them all together so they can talk to each other over an internal network. One `docker compose up` and everything starts.

### Jenkins Pipeline

Jenkins watches the GitHub repo. When it sees a new push, it runs through the stages — checkout the code, install dependencies, run tests, build the Docker images, push them to Docker Hub, and then deploy on EC2. The whole thing is defined in the Jenkinsfile in the repo.

## Pipeline Stages

1. Checkout code from GitHub
2. Install backend dependencies
3. Run tests
4. Build Docker images for frontend and backend
5. Push images to Docker Hub
6. Deploy containers on EC2

Once this is set up it just works — push code and the new version is live in a couple minutes.

reach me if you need the backend EC2 instances full access or backend server full access  : 9391

## Deployment Status

Here's what the containers look like running on the EC2 instance:

```bash
ubuntu@ip-172-31-35-8:~$ docker ps
docker compose -f /home/jenkins-deploy/taskflow-devops/docker-compose.yml ps
CONTAINER ID   IMAGE                             COMMAND                  CREATED              STATUS                          PORTS                                 NAMES
ba22f16ad8df   vinayashish/taskflow-frontend:5   "/docker-entrypoint.…"   About a minute ago   Up About a minute (unhealthy)   0.0.0.0:80->80/tcp, [::]:80->80/tcp   taskflow-frontend
ba182999cbc2   vinayashish/taskflow-backend:5    "docker-entrypoint.s…"   About a minute ago   Up About a minute (healthy)     5000/tcp                              taskflow-backend
708da3d9f730   mysql:8.0                         "docker-entrypoint.s…"   2 days ago           Up About an hour (healthy)      3306/tcp, 33060/tcp                   taskflow-mysql

NAME                IMAGE                             COMMAND                  SERVICE    CREATED              STATUS                          PORTS
taskflow-backend    vinayashish/taskflow-backend:5    "docker-entrypoint.s…"   backend    About a minute ago   Up About a minute (healthy)     5000/tcp
taskflow-frontend   vinayashish/taskflow-frontend:5   "/docker-entrypoint.…"   frontend   About a minute ago   Up About a minute (unhealthy)   0.0.0.0:80->80/tcp, [::]:80->80/tcp
taskflow-mysql      mysql:8.0                         "docker-entrypoint.s…"   mysql      2 days ago           Up About an hour (healthy)      3306/tcp, 33060/tcp
```

## AWS and Monitoring

The whole thing is hosted on an AWS EC2 instance. I also set up AWS budget alerts and SNS notifications to keep an eye on costs and know if something goes wrong.
