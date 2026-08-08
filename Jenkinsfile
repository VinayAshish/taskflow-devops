pipeline {
    agent any

    environment {
        DOCKERHUB_CREDENTIALS = credentials('dockerhub-creds')
        DOCKERHUB_USERNAME    = "${DOCKERHUB_CREDENTIALS_USR}"
        IMAGE_TAG             = "${BUILD_NUMBER}"
        PROJECT_DIR           = "/home/jenkins-deploy/taskflow-devops"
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

                  export DOCKERHUB_USERNAME=${DOCKERHUB_USERNAME}
                  export IMAGE_TAG=${IMAGE_TAG}

                  docker compose pull backend frontend
                  docker compose up -d --remove-orphans

                  docker image prune -f
                """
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
