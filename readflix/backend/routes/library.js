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

// Отримати всі книги користувача (з гарантованим полем status)
router.get("/", auth, (req, res) => {
  const db = readDB();
  let books = db.library?.filter((b) => b.userId === req.user.id) || [];
  // Додаємо статус за замовчуванням, якщо відсутній (для старих книг)
  books = books.map(book => ({
    ...book,
    status: book.status || "in_progress"
  }));
  res.json(books);
});

// Додати книгу (з полем status за замовчуванням)
router.post("/", auth, (req, res) => {
  const { title, author, pages, type, cover, googleBooksId } = req.body;

  if (!title || !author) {
    return res.status(400).json({ message: "Назва та автор обов'язкові" });
  }

  const db = readDB();
  if (!db.library) db.library = [];

  // Перевірка на дублікат
  const existing = db.library.find(
      (item) =>
          item.userId === req.user.id &&
          ( (googleBooksId && item.googleBooksId === googleBooksId) ||
              (!googleBooksId && item.title === title && item.author === author) )
  );

  if (existing) {
    return res.status(409).json({ message: "Книга вже в бібліотеці", book: existing });
  }

  const book = {
    id: Date.now().toString(),
    userId: req.user.id,
    title,
    author,
    pages: Number(pages) || 0,
    type: type || "paper",
    progress: 0,
    cover: cover || "",
    googleBooksId: googleBooksId || null,
    status: "in_progress",          // Статус за замовчуванням: "В процесі"
    createdAt: new Date().toISOString()
  };

  db.library.push(book);
  writeDB(db);
  res.json(book);
});

// Оновити прогрес (існуючий маршрут)
router.patch("/:id", auth, (req, res) => {
  const { progress } = req.body;
  const db = readDB();

  const book = db.library.find(
      (item) => item.id === req.params.id && item.userId === req.user.id
  );

  if (!book) {
    return res.status(404).json({ message: "Книгу не знайдено" });
  }

  book.progress = Math.max(0, Math.min(100, Number(progress) || 0));
  writeDB(db);

  res.json(book);
});

// НОВИЙ МАРШРУТ: оновити статус книги
router.patch("/:id/status", auth, (req, res) => {
  const { status } = req.body;
  const validStatuses = ["in_progress", "completed", "planned"];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ message: "Невірний статус" });
  }

  const db = readDB();
  const book = db.library.find(
      (item) => item.id === req.params.id && item.userId === req.user.id
  );

  if (!book) {
    return res.status(404).json({ message: "Книгу не знайдено" });
  }

  book.status = status;
  writeDB(db);
  res.json(book);
});

// Видалити книгу
router.delete("/:id", auth, (req, res) => {
  const db = readDB();

  db.library = (db.library || []).filter(
      (item) => !(item.id === req.params.id && item.userId === req.user.id)
  );

  writeDB(db);
  res.json({ success: true });
});

module.exports = router;

// GET /api/library/:id – отримати конкретну книгу з бібліотеки
router.get("/:id", auth, (req, res) => {
  const db = readDB();
  const book = db.library?.find(
      (b) => b.id === req.params.id && b.userId === req.user.id
  );
  if (!book) {
    return res.status(404).json({ message: "Книгу не знайдено" });
  }
  res.json(book);
});