const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'mysql',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'taskflow_user',
  password: process.env.DB_PASSWORD || 'taskflow_pass',
  database: process.env.DB_NAME || 'taskflow_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// MySQL container can take a few seconds to be ready even after Docker
// reports it "healthy" for the very first boot. This retries the first
// connection instead of crashing the backend container immediately.
async function waitForDb(retries = 15, delayMs = 3000) {
  for (let i = 1; i <= retries; i++) {
    try {
      const conn = await pool.getConnection();
      conn.release();
      console.log('✅ Connected to MySQL database');
      return;
    } catch (err) {
      console.log(`⏳ Waiting for MySQL... attempt ${i}/${retries} (${err.code})`);
      await new Promise((res) => setTimeout(res, delayMs));
    }
  }
  throw new Error('Could not connect to MySQL after multiple retries');
}

module.exports = { pool, waitForDb };
