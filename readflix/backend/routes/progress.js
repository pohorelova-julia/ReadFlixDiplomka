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

// Отримати прогрес для конкретної книги
router.get("/:bookId", authMiddleware, (req, res) => {
  const db = readDb();
  const progress = db.progress.find(
      (p) => p.userId === req.user.id && p.bookId === req.params.bookId
  );

  // Якщо прогресу немає, повертаємо дефолтний
  const result = progress || {
    bookId: req.params.bookId,
    pagesRead: 0,
    totalMinutes: 0,
    updatedAt: null
  };
  res.json(result);
});

// Зберегти / оновити прогрес
router.post("/", authMiddleware, (req, res) => {
  const { bookId, pagesRead, totalMinutes } = req.body;

  if (!bookId) {
    return res.status(400).json({ message: "bookId обов'язковий" });
  }
  if (pagesRead === undefined || totalMinutes === undefined) {
    return res.status(400).json({ message: "pagesRead та totalMinutes обов'язкові" });
  }

  const db = readDb();
  if (!db.progress) db.progress = [];

  const existingIndex = db.progress.findIndex(
      (p) => p.userId === req.user.id && p.bookId === bookId
  );

  const now = new Date().toISOString();

  if (existingIndex !== -1) {
    // Оновлюємо існуючий запис
    db.progress[existingIndex].pagesRead = Math.max(0, pagesRead);
    db.progress[existingIndex].totalMinutes = Math.max(0, totalMinutes);
    db.progress[existingIndex].updatedAt = now;
  } else {
    // Створюємо новий
    db.progress.push({
      id: Date.now().toString(),
      userId: req.user.id,
      bookId,
      pagesRead: Math.max(0, pagesRead),
      totalMinutes: Math.max(0, totalMinutes),
      updatedAt: now
    });
  }

  writeDb(db);
  res.json({ success: true });
});

module.exports = router;