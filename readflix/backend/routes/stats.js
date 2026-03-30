const express = require("express");
const fs = require("fs");
const path = require("path");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();
const dbPath = path.join(__dirname, "../data/db.json");

function readDb() {
  return JSON.parse(fs.readFileSync(dbPath, "utf-8"));
}

function writeDb(data) {
  fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
}

router.get("/", authMiddleware, (req, res) => {
  const db = readDb();
  const stats = db.stats.filter((s) => s.userId === req.user.id);
  res.json(stats);
});

router.post("/", authMiddleware, (req, res) => {
  const { date, pages } = req.body;

  if (!date || typeof pages !== "number") {
    return res.status(400).json({ message: "Некоректні дані" });
  }

  const db = readDb();
  const existing = db.stats.find(
    (s) => s.userId === req.user.id && s.date === date
  );

  if (existing) {
    existing.pages += pages;
  } else {
    db.stats.push({
      id: Date.now().toString(),
      userId: req.user.id,
      date,
      pages
    });
  }

  writeDb(db);
  res.json({ success: true });
});

module.exports = router;