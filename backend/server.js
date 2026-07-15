const express = require('express');
const cors = require('cors');
require('dotenv').config();
const { pool, waitForDb } = require('./db');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// ---------- Health check (used by Docker healthcheck & load balancers) ----------
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', db: 'connected', time: new Date().toISOString() });
  } catch (err) {
    res.status(500).json({ status: 'error', db: 'disconnected', error: err.message });
  }
});

// ---------- Stats (for dashboard cards) ----------
app.get('/api/stats', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        COUNT(*) AS total,
        SUM(status = 'Pending') AS pending,
        SUM(status = 'In Progress') AS in_progress,
        SUM(status = 'Completed') AS completed
      FROM tasks
    `);
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- Get all tasks ----------
app.get('/api/tasks', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM tasks ORDER BY created_at DESC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- Create task ----------
app.post('/api/tasks', async (req, res) => {
  try {
    const { title, description, category, priority, status, due_date } = req.body;
    if (!title || !title.trim()) {
      return res.status(400).json({ error: 'Title is required' });
    }
    const [result] = await pool.query(
      `INSERT INTO tasks (title, description, category, priority, status, due_date)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [title, description || '', category || 'General', priority || 'Medium', status || 'Pending', due_date || null]
    );
    const [rows] = await pool.query('SELECT * FROM tasks WHERE id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- Update task ----------
app.put('/api/tasks/:id', async (req, res) => {
  try {
    const { title, description, category, priority, status, due_date } = req.body;
    const { id } = req.params;
    await pool.query(
      `UPDATE tasks SET title = ?, description = ?, category = ?, priority = ?, status = ?, due_date = ?
       WHERE id = ?`,
      [title, description, category, priority, status, due_date || null, id]
    );
    const [rows] = await pool.query('SELECT * FROM tasks WHERE id = ?', [id]);
    if (!rows.length) return res.status(404).json({ error: 'Task not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- Delete task ----------
app.delete('/api/tasks/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const [result] = await pool.query('DELETE FROM tasks WHERE id = ?', [id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Task not found' });
    res.json({ message: 'Task deleted', id: Number(id) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- Start server after DB is reachable ----------
waitForDb()
  .then(() => {
    app.listen(PORT, () => console.log(`🚀 TaskFlow backend running on port ${PORT}`));
  })
  .catch((err) => {
    console.error('❌ Failed to start server:', err.message);
    process.exit(1);
  });
