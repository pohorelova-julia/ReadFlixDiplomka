const express = require("express");
const router = express.Router();

function mapBook(item) {
  return {
    id: item.id,
    title: item.volumeInfo?.title || "Без назви",
    authors: item.volumeInfo?.authors || ["Невідомий автор"],
    description: item.volumeInfo?.description || "Опис відсутній",
    image: item.volumeInfo?.imageLinks?.thumbnail || "https://via.placeholder.com/128x190?text=No+Cover",
    publishedDate: item.volumeInfo?.publishedDate || "",
    categories: item.volumeInfo?.categories || [],
    pageCount: item.volumeInfo?.pageCount || 0,
    publisher: item.volumeInfo?.publisher || "",
    language: item.volumeInfo?.language || "",
    previewLink: item.volumeInfo?.previewLink || "",
    averageRating: item.volumeInfo?.averageRating || 0,
    ratingsCount: item.volumeInfo?.ratingsCount || 0
  };
}

// Основний маршрут для українських книг
router.get("/ukrainian", async (req, res) => {
  // Можна змінити пошуковий запит на будь-який інший
  const searchQuery = req.query.q || "сучасна українська проза";
  try {
    // Додаємо фільтр за темою "fiction" (художня література)
    const url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(searchQuery)}+subject:fiction&langRestrict=uk&maxResults=30`;
    const response = await fetch(url);
    const data = await response.json();

    if (!data.items) {
      return res.status(404).json([]);
    }

    // Фільтруємо книги, щоб прибрати підручники та довідники
    const filteredBooks = data.items.filter(item => {
      const categories = item.volumeInfo?.categories || [];
      // Залишаємо тільки явно художні категорії
      return categories.some(cat =>
          cat.toLowerCase().includes("fiction") ||
          cat.toLowerCase().includes("novel") ||
          cat.toLowerCase().includes("story") ||
          cat.toLowerCase().includes("prose") ||
          cat.toLowerCase().includes("romance") ||
          cat.toLowerCase().includes("fantasy") ||
          cat.toLowerCase().includes("mystery") ||
          cat.toLowerCase().includes("thriller")
      );
    });

    // Якщо після фільтрації нічого не залишилось – беремо всі
    const booksToMap = filteredBooks.length ? filteredBooks : data.items;
    const books = booksToMap.slice(0, 20).map(mapBook); // не більше 20 книг
    res.json(books);
  } catch (error) {
    console.error("Помилка при отриманні українських книг:", error);
    res.status(500).json([]);
  }
});

// Пошук з аналогічним фільтром
router.get("/search", async (req, res) => {
  const q = req.query.q || "";
  if (!q.trim()) return res.json([]);
  try {
    const url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}+subject:fiction&langRestrict=uk&maxResults=24`;
    const response = await fetch(url);
    const data = await response.json();
    const books = (data.items || []).map(mapBook);
    res.json(books);
  } catch (error) {
    console.error("Помилка пошуку:", error);
    res.status(500).json([]);
  }
});

// Отримання однієї книги
router.get("/:id", async (req, res) => {
  try {
    const response = await fetch(`https://www.googleapis.com/books/v1/volumes/${req.params.id}`);
    const item = await response.json();
    res.json(mapBook(item));
  } catch (error) {
    res.status(500).json({ message: "Помилка завантаження книги" });
  }
});

module.exports = router;