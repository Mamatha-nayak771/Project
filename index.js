import express from "express";
import mysql from "mysql2/promise";
import dotenv from "dotenv";
import bodyParser from "body-parser";
import axios from "axios";

dotenv.config();
const app = express();
app.use(bodyParser.json());

// MySQL connection pool
let db;
(async () => {
  db = await mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
  });
})();

// Create Job
app.post("/jobs", async (req, res) => {
  try {
    const { taskName, payload, priority } = req.body;
    if (!taskName || !payload || !priority) {
      return res.status(400).json({ error: "Missing required fields" });
    }
    const [result] = await db.query(
      "INSERT INTO jobs (taskName, payload, priority, status) VALUES (?, ?, ?, 'pending')",
      [taskName, JSON.stringify(payload), priority]
    );
    res.json({ id: result.insertId, status: "pending" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// List Jobs
app.get("/jobs", async (req, res) => {
  try {
    const { status, priority } = req.query;
    let query = "SELECT * FROM jobs WHERE 1=1";
    const params = [];
    if (status) { query += " AND status=?"; params.push(status); }
    if (priority) { query += " AND priority=?"; params.push(priority); }
    const [rows] = await db.query(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

// Job Detail
app.get("/jobs/:id", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM jobs WHERE id=?", [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: "Job not found" });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

// Run Job
app.post("/run-job/:id", async (req, res) => {
  try {
    const jobId = req.params.id;
    await db.query("UPDATE jobs SET status='running' WHERE id=?", [jobId]);

    setTimeout(async () => {
      const [rows] = await db.query("SELECT * FROM jobs WHERE id=?", [jobId]);
      if (!rows.length) return;
      const job = rows[0];

      await db.query("UPDATE jobs SET status='completed', updatedAt=NOW() WHERE id=?", [jobId]);

      try {
        const response = await axios.post(process.env.WEBHOOK_URL, {
          jobId: job.id,
          taskName: job.taskName,
          priority: job.priority,
          payload: JSON.parse(job.payload),
          completedAt: new Date().toISOString(),
        });
        console.log("Webhook sent:", response.status);
      } catch (err) {
        console.error("Webhook error:", err.message);
      }
    }, 3000);

    res.json({ message: "Job started", jobId });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

app.listen(4000, () => console.log("Backend running on port 4000"));
