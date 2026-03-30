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

router.get("/", auth, (req, res) => {
  const db = readDB();
  const reminders = (db.reminders || []).filter((r) => r.userId === req.user.id);
  res.json(reminders);
});

router.post("/", auth, (req, res) => {
  const { time, label } = req.body;

  if (!time) {
    return res.status(400).json({ message: "Час нагадування обов'язковий" });
  }

  const db = readDB();

  const reminder = {
    id: Date.now().toString(),
    userId: req.user.id,
    time,
    label: label || "Час читати",
    createdAt: new Date().toISOString()
  };

  if (!db.reminders) db.reminders = [];
  db.reminders.push(reminder);

  writeDB(db);
  res.json(reminder);
});

router.delete("/:id", auth, (req, res) => {
  const db = readDB();

  db.reminders = (db.reminders || []).filter(
    (r) => !(r.id === req.params.id && r.userId === req.user.id)
  );

  writeDB(db);
  res.json({ success: true });
});

module.exports = router;