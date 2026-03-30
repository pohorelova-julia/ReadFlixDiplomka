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
  const progress = db.progress.find(
    (p) => p.userId === req.user.id && p.bookId === req.params.bookId
  );

  res.json(
    progress || {
      bookId: req.params.bookId,
      progressPercent: 0,
      currentPage: 0,
      minutesRead: 0,
      format: "epub"
    }
  );
});

router.post("/", authMiddleware, (req, res) => {
  const { bookId, progressPercent, currentPage, minutesRead, format } = req.body;

  if (!bookId) {
    return res.status(400).json({ message: "bookId обов'язковий" });
  }

  const db = readDb();
  const existing = db.progress.find(
    (p) => p.userId === req.user.id && p.bookId === bookId
  );

  if (existing) {
    existing.progressPercent = progressPercent ?? existing.progressPercent;
    existing.currentPage = currentPage ?? existing.currentPage;
    existing.minutesRead = minutesRead ?? existing.minutesRead;
    existing.format = format ?? existing.format ?? "epub";
    existing.updatedAt = new Date().toISOString();
  } else {
    db.progress.push({
      id: Date.now().toString(),
      userId: req.user.id,
      bookId,
      progressPercent: progressPercent || 0,
      currentPage: currentPage || 0,
      minutesRead: minutesRead || 0,
      format: format || "epub",
      updatedAt: new Date().toISOString()
    });
  }

  writeDb(db);
  res.json({ success: true });
});

module.exports = router;