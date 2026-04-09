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

// Допоміжна функція для оновлення щоденної статистики
function updateStats(userId, pagesReadToday) {
  const db = readDb();
  if (!db.stats) db.stats = [];
  const today = new Date().toISOString().slice(0, 10);
  const existing = db.stats.find(s => s.userId === userId && s.date === today);
  if (existing) {
    existing.pages += pagesReadToday;
  } else {
    db.stats.push({
      id: Date.now().toString(),
      userId,
      date: today,
      pages: pagesReadToday
    });
  }
  writeDb(db);
}

// Отримати прогрес для конкретної книги
router.get("/:bookId", authMiddleware, (req, res) => {
  const db = readDb();
  const progress = db.progress.find(
      (p) => p.userId === req.user.id && p.bookId === req.params.bookId
  );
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
  let pagesDiff = pagesRead; // якщо запису немає, вважаємо, що всі сторінки прочитані зараз

  if (existingIndex !== -1) {
    const oldPages = db.progress[existingIndex].pagesRead || 0;
    pagesDiff = Math.max(0, pagesRead - oldPages);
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

  // Якщо є нові сторінки – оновлюємо щоденну статистику
  if (pagesDiff > 0) {
    updateStats(req.user.id, pagesDiff);
  }

  res.json({ success: true });
});

module.exports = router;