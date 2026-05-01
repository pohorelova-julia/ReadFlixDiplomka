const express = require("express");
const fs = require("fs");
const path = require("path");
const router = express.Router();

const dbPath = path.join(__dirname, "../data/db.json");

function readDB() {
  return JSON.parse(fs.readFileSync(dbPath, "utf-8"));
}

// Трансформація даних Gutendex -> наш формат
function transformGutendexBook(book) {
  return {
    id: String(book.id),
    title: book.title,
    authors: book.authors?.map(a => a.name) || ["Невідомий автор"],
    description: book.subjects?.slice(0, 3).join(", ") || "Опис відсутній",
    // Виправлення 1: спочатку перевіряємо image/jpeg, потім fallback
    cover: book.formats?.["image/jpeg"] || `https://www.gutenberg.org/cache/epub/${book.id}/pg${book.id}.cover.medium.jpg`,
    pageCount: 0,
    language: book.languages?.[0] || "en",
    downloadLink: book.formats?.["text/plain"] || null,
    subjects: book.subjects || [],
  };
}

async function searchGutendex(queryParams) {
  const url = `https://gutendex.com/books?${queryParams}`;
  const res = await fetch(url);
  const data = await res.json();
  return data.results.map(transformGutendexBook);
}

// Пошук за текстом
router.get("/search", async (req, res) => {
  const q = req.query.q || "";
  if (!q.trim()) return res.json([]);
  try {
    const params = new URLSearchParams({
      search: q,
      languages: "uk,en",
    });
    const books = await searchGutendex(params.toString());
    res.json(books);
  } catch (err) {
    console.error("Помилка пошуку Gutendex:", err);
    res.status(500).json([]);
  }
});

// Книги за жанром (topic)
router.get("/genre/:genre", async (req, res) => {
  const genre = req.params.genre;
  try {
    const params = new URLSearchParams({
      topic: genre,
      languages: "uk,en",
    });
    const books = await searchGutendex(params.toString());
    res.json(books);
  } catch (err) {
    console.error(`Помилка завантаження жанру ${genre}:`, err);
    res.status(500).json([]);
  }
});

// Рекомендації – популярні книги
router.get("/recommendations", async (req, res) => {
  try {
    const params = new URLSearchParams({
      sort: "popular",
      languages: "uk,en",
    });
    const books = await searchGutendex(params.toString());
    res.json(books.slice(0, 20));
  } catch (err) {
    console.error("Помилка рекомендацій:", err);
    res.status(500).json([]);
  }
});

// Отримання однієї книги за ID
router.get("/:id", async (req, res) => {
  const id = req.params.id;
  try {
    const url = `https://gutendex.com/books/${id}`;
    const response = await fetch(url);
    const book = await response.json();
    if (!book || !book.id) {
      return res.status(404).json({ message: "Книгу не знайдено" });
    }
    res.json(transformGutendexBook(book));
  } catch (err) {
    console.error("Помилка отримання книги:", err);
    res.status(500).json({ message: "Помилка завантаження книги" });
  }
});

// Отримання тексту книги для читання
router.get("/:id/content", async (req, res) => {
  const id = req.params.id;
  try {
    const metaUrl = `https://gutendex.com/books/${id}`;
    const metaRes = await fetch(metaUrl);
    const book = await metaRes.json();
    // Виправлення 2: шукаємо обидва можливі ключі для plain text
    const txtUrl = book.formats?.["text/plain"] || book.formats?.["text/plain; charset=utf-8"];
    if (!txtUrl) {
      return res.status(404).json({
        message: "Текст цієї книги не доступний для читання онлайн. Спробуйте EPUB або PDF.",
      });
    }
    const textRes = await fetch(txtUrl);
    const text = await textRes.text();
    res.json({ content: text });
  } catch (err) {
    console.error("Помилка отримання тексту книги:", err);
    res.status(500).json({ message: "Не вдалося завантажити текст" });
  }
});

// Статистика книги в бібліотеках (без змін)
router.get("/:id/library-stats", (req, res) => {
  const bookId = req.params.id;
  const db = readDB();
  const library = db.library || [];

  const stats = {
    total: 0,
    in_progress: 0,
    completed: 0,
    planned: 0,
  };

  library.forEach(entry => {
    if (entry.googleBooksId === bookId) {
      stats.total++;
      const status = entry.status || "in_progress";
      if (status === "in_progress") stats.in_progress++;
      else if (status === "completed") stats.completed++;
      else if (status === "planned") stats.planned++;
    }
  });

  res.json(stats);
});

module.exports = router;