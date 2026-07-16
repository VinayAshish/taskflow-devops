// TaskFlow CI/CD Pipeline
//
// Assumes Jenkins is installed on the SAME EC2 instance that hosts the
// application (the simplest, beginner-friendly setup — see README.md).
// The "Deploy" stage therefore runs docker compose directly on that box
// instead of over SSH. If you later split Jenkins onto its own server,
// see the commented SSH alternative at the bottom of the Deploy stage.

pipeline {
    agent any

    environment {
        DOCKERHUB_CREDENTIALS = credentials('dockerhub-creds') // Jenkins credential ID
        DOCKERHUB_USERNAME    = "${DOCKERHUB_CREDENTIALS_USR}"
        IMAGE_TAG             = "${BUILD_NUMBER}"
        PROJECT_DIR           = "/home/jenkins-deploy/taskflow-devops" // deployment copy on the EC2 host
    }

    options {
        timestamps()
        disableConcurrentBuilds()
    }

    stages {

        stage('Checkout') {
            steps {
                echo "Checking out source code from GitHub..."
                checkout scm
            }
        }

        stage('Install Dependencies & Build') {
            steps {
                dir('backend') {
                    sh 'npm install'
                }
            }
        }

        stage('Run Tests') {
            steps {
                dir('backend') {
                    sh 'npm test'
                }
            }
        }

        stage('Build Docker Images') {
            steps {
                sh """
                  docker build -t ${DOCKERHUB_USERNAME}/taskflow-backend:${IMAGE_TAG} \
                               -t ${DOCKERHUB_USERNAME}/taskflow-backend:latest ./backend

                  docker build -t ${DOCKERHUB_USERNAME}/taskflow-frontend:${IMAGE_TAG} \
                               -t ${DOCKERHUB_USERNAME}/taskflow-frontend:latest ./frontend
                """
            }
        }

        stage('Push Docker Images to Docker Hub') {
            steps {
                sh """
                  echo \$DOCKERHUB_CREDENTIALS_PSW | docker login -u \$DOCKERHUB_CREDENTIALS_USR --password-stdin

                  docker push ${DOCKERHUB_USERNAME}/taskflow-backend:${IMAGE_TAG}
                  docker push ${DOCKERHUB_USERNAME}/taskflow-backend:latest
                  docker push ${DOCKERHUB_USERNAME}/taskflow-frontend:${IMAGE_TAG}
                  docker push ${DOCKERHUB_USERNAME}/taskflow-frontend:latest
                """
            }
        }

        stage('Deploy to EC2') {
            steps {
                sh """
                  mkdir -p ${PROJECT_DIR}
                  cp -r ./* ${PROJECT_DIR}/ 2>/dev/null || true
                  cp docker-compose.yml ${PROJECT_DIR}/docker-compose.yml

                  cd ${PROJECT_DIR}

                  # .env must already exist on the server (created manually once,
                  # see README "Deployment steps" — it holds DB passwords and is
                  # never committed to GitHub).
                  export DOCKERHUB_USERNAME=${DOCKERHUB_USERNAME}
                  export IMAGE_TAG=${IMAGE_TAG}

                  docker compose pull backend frontend
                  docker compose up -d --remove-orphans

                  # Clean up dangling images to save disk space on the instance
                  docker image prune -f
                """

                // ---- Alternative: deploying to a SEPARATE EC2 instance over SSH ----
                // Install the "SSH Agent" Jenkins plugin, add your EC2 .pem key as an
                // SSH credential (id: 'ec2-ssh-key'), then replace the sh step above with:
                //
                // sshagent(credentials: ['ec2-ssh-key']) {
                //   sh """
                //     ssh -o StrictHostKeyChecking=no ubuntu@<EC2_PUBLIC_IP> '
                //       cd ${PROJECT_DIR} &&
                //       export DOCKERHUB_USERNAME=${DOCKERHUB_USERNAME} &&
                //       export IMAGE_TAG=${IMAGE_TAG} &&
                //       docker compose pull backend frontend &&
                //       docker compose up -d --remove-orphans
                //     '
                //   """
                // }
            }
        }
    }

    post {
        success {
            echo "✅ Pipeline succeeded — TaskFlow deployed with image tag ${IMAGE_TAG}"
        }
        failure {
            echo "❌ Pipeline failed — check the stage logs above"
        }
        always {
            sh 'docker logout || true'
        }
    }
}
