# Multi Container App Deployment on AWS EC2 using Docker & Jenkins

## Task Flow

A simple task management dashboard for the users to create, view, update, and delete tasks through a browser interface. 
The frontend handles user interaction, the backend processes API requests, and the database stores task data persistently.

TaskFlow is a web-based task manager built as a multi-container application. It demonstrates modern DevOps practices by combining:

- a frontend served by Nginx
- a backend API powered by Node.js and Express
- a MySQL database
- Jenkins-based CI/CD automation
- deployment to an AWS EC2 instance

The goal is to show how code changes can flow from GitHub to a live server with full automation, container management, and cloud monitoring.


## How the Whole Project Works

1. A developer writes or updates code locally.
2. Changes are pushed to the GitHub repository.
3. Jenkins detects the push and starts the pipeline.
4. Jenkins installs dependencies, runs tests, builds Docker images, and pushes them to Docker Hub.
5. The latest images are deployed to the AWS EC2 instance.
6. The EC2 instance runs the frontend, backend, and database containers together.
7. End users interact with the application through the browser.

## Architecture Diagram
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

## Project Breakdown

### Frontend

The frontend is served by Nginx and delivers the TaskFlow user interface. It collects user actions and forwards them to the backend API.

### Backend

The backend is built with Node.js and Express. It provides API endpoints to:

- fetch tasks
- create new tasks
- update existing tasks
- delete tasks
- report service health

### Database

MySQL stores all task data. The database is managed as a separate container and keeps data persistent between container restarts.

### Containerization

Docker packages the frontend, backend, and database into separate containers. Docker Compose manages the multi-container stack, ensuring all services start together and can communicate over an internal network.

### CI/CD Pipeline

Jenkins automates the deployment pipeline. It monitors GitHub, runs tests, builds Docker images, pushes them to Docker Hub, and deploys the latest containers to AWS EC2.

## Jenkins Pipeline Flow

1. Checkout the latest code from GitHub.
2. Install backend dependencies.
3. Run automated tests.
4. Build Docker images for frontend and backend.
5. Push images to Docker Hub.
6. Deploy the latest containers on the EC2 instance.

This pipeline makes deployments repeatable, consistent, and faster.

## Recent Deployment Status

The live EC2 deployment was inspected from the server using `docker compose`.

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

## AWS and Monitoring Setup

The application is hosted on an AWS EC2 instance to provide an internet-facing deployment target. AWS budgets and SNS alerts help with cloud cost control and operational visibility.