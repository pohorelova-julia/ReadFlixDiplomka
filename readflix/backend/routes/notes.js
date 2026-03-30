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

router.get("/:bookId", authMiddleware, (req, res) => {
  const db = readDb();
  const notes = db.notes.filter(
    (note) => note.userId === req.user.id && note.bookId === req.params.bookId
  );
  res.json(notes);
});

router.post("/", authMiddleware, (req, res) => {
  const { bookId, text, location, selectedText } = req.body;

  if (!bookId || !text) {
    return res.status(400).json({ message: "Недостатньо даних" });
  }

  const db = readDb();

  const note = {
    id: Date.now().toString(),
    userId: req.user.id,
    bookId,
    text,
    location: location || "",
    selectedText: selectedText || "",
    createdAt: new Date().toISOString()
  };

  db.notes.unshift(note);
  writeDb(db);

  res.json(note);
});

router.delete("/:id", authMiddleware, (req, res) => {
  const db = readDb();

  db.notes = db.notes.filter(
    (note) => !(note.id === req.params.id && note.userId === req.user.id)
  );

  writeDb(db);
  res.json({ success: true });
});

module.exports = router;