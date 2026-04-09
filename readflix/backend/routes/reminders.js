const express = require("express");
const fs = require("fs");
const path = require("path");
const auth = require("../middleware/authMiddleware");

const router = express.Router();
const dbPath = path.join(__dirname, "../data/db.json");

function readDB() {
  return JSON.parse(fs.readFileSync(dbPath, "utf-8"));
}

function writeDB(data) {
  fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
}

// Отримати всі нагадування користувача
router.get("/", auth, (req, res) => {
  const db = readDB();
  const reminders = (db.reminders || []).filter((r) => r.userId === req.user.id);
  res.json(reminders);
});

// Додати нагадування (з email користувача)
router.post("/", auth, (req, res) => {
  const { time, label } = req.body;
  if (!time) {
    return res.status(400).json({ message: "Час нагадування обов'язковий" });
  }

  const db = readDB();
  // Знаходимо email та ім'я користувача з бази
  const user = db.users.find(u => u.id === req.user.id);
  if (!user) {
    return res.status(404).json({ message: "Користувача не знайдено" });
  }

  const reminder = {
    id: Date.now().toString(),
    userId: req.user.id,
    userEmail: user.email,
    userName: user.name,
    time,               // формат "HH:MM"
    label: label || "Час читати",
    createdAt: new Date().toISOString(),
    lastSent: null,     // дата останнього надсилання (щоб не дублювати)
  };

  if (!db.reminders) db.reminders = [];
  db.reminders.push(reminder);
  writeDB(db);

  res.json(reminder);
});

// Видалити нагадування
router.delete("/:id", auth, (req, res) => {
  const db = readDB();
  db.reminders = (db.reminders || []).filter(
      (r) => !(r.id === req.params.id && r.userId === req.user.id)
  );
  writeDB(db);
  res.json({ success: true });
});

module.exports = router;