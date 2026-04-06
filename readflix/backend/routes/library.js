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
  const books = db.library?.filter((b) => b.userId === req.user.id) || [];
  res.json(books);
});

router.get("/:id", auth, (req, res) => {
  const db = readDB();
  const book = db.library?.find(
      (item) => item.id === req.params.id && item.userId === req.user.id
  );
  if (!book) {
    return res.status(404).json({ message: "Книгу не знайдено" });
  }
  res.json(book);
});

router.post("/", auth, (req, res) => {
  const { title, author, pages, type, cover, googleBooksId } = req.body;

  if (!title || !author) {
    return res.status(400).json({ message: "Назва та автор обов'язкові" });
  }

  const db = readDB();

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
    createdAt: new Date().toISOString()
  };

  if (!db.library) db.library = [];
  db.library.push(book);

  writeDB(db);
  res.json(book);
});

// ✅ ВИПРАВЛЕНО: додано можливість оновлювати cover та pages
router.patch("/:id", auth, (req, res) => {
  const { progress, googleBooksId, cover, pages } = req.body;
  const db = readDB();

  const book = db.library.find(
      (item) => item.id === req.params.id && item.userId === req.user.id
  );

  if (!book) {
    return res.status(404).json({ message: "Книгу не знайдено" });
  }

  if (progress !== undefined) {
    book.progress = Math.max(0, Math.min(100, Number(progress) || 0));
  }
  if (googleBooksId !== undefined) {
    book.googleBooksId = googleBooksId;
  }
  if (cover !== undefined) {
    book.cover = cover;
  }
  if (pages !== undefined) {
    book.pages = Number(pages) || 0;
  }

  writeDB(db);
  res.json(book);
});

router.delete("/:id", auth, (req, res) => {
  const db = readDB();

  db.library = (db.library || []).filter(
      (item) => !(item.id === req.params.id && item.userId === req.user.id)
  );

  writeDB(db);
  res.json({ success: true });
});

module.exports = router;