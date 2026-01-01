import express from "express";
import cors from "cors";
import sqlite3 from "sqlite3";

const app = express();
app.use(cors());
app.use(express.json());

const db = new sqlite3.Database("./db.sqlite");

db.run(`CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  balance INTEGER DEFAULT 0,
  daily_taps INTEGER DEFAULT 0,
  last_day TEXT
)`);

function today() {
  return new Date().toISOString().slice(0, 10);
}

app.post("/tap", (req, res) => {
  const { userId } = req.body;
  if (!userId) return res.json({ error: "NO_USER" });

  db.get("SELECT * FROM users WHERE id=?", [userId], (_, user) => {
    let taps = user?.daily_taps || 0;
    let day = user?.last_day;

    if (day !== today()) {
      taps = 0;
      day = today();
    }

    if (taps >= 1000) {
      return res.json({ error: "DAILY_LIMIT" });
    }

    db.run(
      "INSERT OR IGNORE INTO users(id) VALUES(?)",
      [userId]
    );

    db.run(
      "UPDATE users SET balance=balance+1, daily_taps=?, last_day=? WHERE id=?",
      [taps + 1, day, userId],
      () => {
        db.get(
          "SELECT balance FROM users WHERE id=?",
          [userId],
          (_, row) => res.json({ balance: row.balance })
        );
      }
    );
  });
});

app.get("/leaderboard", (_, res) => {
  db.all(
    "SELECT id, balance FROM users ORDER BY balance DESC LIMIT 50",
    [],
    (_, rows) => res.json(rows)
  );
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log("Server running on port", PORT));
