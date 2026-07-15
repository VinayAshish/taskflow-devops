-- TaskFlow Database Schema
-- This file runs automatically the FIRST time the MySQL container starts
-- (Docker mounts it into /docker-entrypoint-initdb.d/)

CREATE TABLE IF NOT EXISTS tasks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(50) DEFAULT 'General',
    priority ENUM('Low', 'Medium', 'High') DEFAULT 'Medium',
    status ENUM('Pending', 'In Progress', 'Completed') DEFAULT 'Pending',
    due_date DATE NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- A few sample rows so the app looks alive on first run
INSERT INTO tasks (title, description, category, priority, status, due_date) VALUES
('Set up EC2 instance', 'Launch and configure the Ubuntu EC2 instance for hosting', 'DevOps', 'High', 'Completed', CURDATE()),
('Configure Jenkins pipeline', 'Build the CI/CD pipeline with all required stages', 'DevOps', 'High', 'In Progress', DATE_ADD(CURDATE(), INTERVAL 2 DAY)),
('Write project README', 'Document architecture, setup and deployment steps', 'Documentation', 'Medium', 'Pending', DATE_ADD(CURDATE(), INTERVAL 5 DAY));
