# Multi Container App Deployment on AWS EC2 using Docker & Jenkins

# TASK FLOW
TaskFlow is a web-based task manager where users can create, view, update, and delete tasks. The frontend gives users a friendly experience, the backend handles the application logic and API actions, and the database stores the real task information. What makes this project valuable is not only the app itself, but also the way it is deployed and managed in a production-like environment.

This project is much more than a simple task manager. It is a practical DevOps journey that shows how a normal web application can be built, containerized, tested, deployed, and monitored in a real cloud setup. The main goal was to connect development and operations in one smooth flow so that every code change can move from the local machine to a live environment with automation and reliability.



# How the Whole Project Works

The project starts with a developer writing or updating the code. Once the changes are pushed to GitHub, Jenkins picks them up and triggers the automation pipeline. The pipeline installs the required dependencies, runs tests, builds Docker images, uploads them to Docker Hub, and deploys the app on an AWS EC2 instance. After that, users can access the application through the browser and interact with it live.

# Architecture Diagram

```mermaid
flowchart LR
    User[User] --> Frontend[Frontend - Nginx]
    Frontend --> Backend[Backend - Node.js / Express]
    Backend --> DB[(MySQL Database)]
    Dev[Developer] --> GitHub[GitHub Repository]
    GitHub --> Jenkins[Jenkins Pipeline]
    Jenkins --> DockerHub[Docker Hub]
    Jenkins --> EC2[AWS EC2 Instance]
    EC2 --> Frontend
    EC2 --> SNS[SNS Notifications]
    SNS --> Team[Team / Admin]
    EC2 --> Budget[AWS Budget Alert]
    Budget --> Team
```

# Detailed Workflow Diagram

```mermaid
flowchart TD
    Dev[Developer] -->|Code Push| GitHub[GitHub Repository]
    GitHub -->|Webhook triggers| Jenkins[Jenkins Pipeline]
    Jenkins -->|Checkout code| Stage1[Checkout + Install Dependencies]
    Stage1 -->|Run tests| Stage2[Test Stage]
    Stage2 -->|Build Docker images| Stage3[Build Images]
    Stage3 -->|Push images| DockerHub[Docker Hub]
    Stage3 -->|Deploy to EC2| EC2[AWS EC2 Instance]

    subgraph EC2-Deployment [EC2 Deployment]
        EC2 --> FE["Frontend Container (Nginx)"]
        EC2 --> BE["Backend Container (Node.js/Express)"]
        EC2 --> DB[("MySQL Container")]
    end

    User[End User] -->|Browser Request| FE
    FE -->|API Request| BE
    BE -->|Database Query| DB
    EC2 -->|Monitoring Alerts| SNS[AWS SNS]
    SNS --> Admin[Ops Team]
```

# Project Breakdown

## Frontend
Tech Stack : HTML, CSS, JS, through Nginx.
Its a simple task flow management dashboard, which collect user actions and send requests to the backend.

## Backend
The backend is built using Node.js and Express. It exposes API endpoints for checking the health of the application, fetching tasks, creating new tasks, updating existing ones, and deleting tasks. This layer acts as the bridge between the user interface and the database.

## Database
MySQL is used to store all task information. It keeps the data organized and persistent so that tasks remain available even after restarts or container updates. The database is kept inside the internal Docker network to improve security and reliability.

## Containerization
Docker is used to package the application into separate services. The frontend, backend, and database each run in their own container, and Docker Compose is used to manage them together. This makes the system easier to deploy, scale, and maintain.

## CI/CD Pipeline
Jenkins acts as the automation engine for the project. It monitors the GitHub repository, runs build and test steps, creates container images, pushes them to Docker Hub, and deploys the latest version to AWS EC2. This reduces manual effort and makes deployments more consistent.

# Step-by-Step Project Process

1. The project begins with the idea of creating a useful task management application.
2. The frontend and backend are developed as separate layers for better structure and maintainability.
3. The backend is connected to MySQL so task data can be stored and retrieved properly.
4. Docker is introduced to package each service and make the environment portable.
5. Docker Compose is used to run the full stack together on one machine or server.
6. Jenkins is connected to GitHub so every new change can trigger the deployment pipeline.
7. The application is deployed on AWS EC2 to make it available over the internet.
8. AWS budgets and SNS notifications are added to strengthen monitoring, cost awareness, and operational visibility.

# Jenkins Pipeline Flow

The pipeline is the main automation path of this project. It follows a clear sequence from source code to live deployment.

1. Checkout the latest code from GitHub
2. Install backend dependencies
3. Run the automated test stage
4. Build Docker images for both frontend and backend
5. Push the images to Docker Hub
6. Deploy the latest containers on the EC2 instance

This pipeline ensures that the application can be delivered in a faster, repeatable, and more professional way.

# AWS and Monitoring Setup

The application is hosted on an AWS EC2 instance, which provides the server space needed to run the project live. AWS budgets were created to keep track of cloud spending and avoid unexpected cost increases. SNS was also implemented to provide update notifications related to the EC2 instance so that important events can be monitored more effectively.

This makes the project feel closer to a real production environment, where technical delivery and cloud operations go hand in hand.

# Why This Project Is Important

This project is important because it combines application development with real DevOps practices. It helps demonstrate how a web app can move from local development to cloud deployment while using version control, automation, containers, and monitoring in a practical and professional way.

# Deployment Link

//DEPLOY LINK
