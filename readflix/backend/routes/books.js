const express = require("express");
const router = express.Router();

function mapBook(item) {
  return {
    id: item.id,
    title: item.volumeInfo?.title || "Без назви",
    authors: item.volumeInfo?.authors || [],
    description: item.volumeInfo?.description || "Опис відсутній",
    image:
      item.volumeInfo?.imageLinks?.thumbnail ||
      "https://via.placeholder.com/128x190?text=No+Cover",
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

router.get("/featured", async (req, res) => {
  try {
    const queries = [
      "bestseller fiction",
      "fantasy novels",
      "science fiction",
      "manga",
      "romance books",
      "mystery thriller"
    ];

    const results = await Promise.all(
      queries.map(async (query) => {
        const response = await fetch(
          `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=12`
        );
        const data = await response.json();

        return {
          title: query,
          books: (data.items || []).map(mapBook)
        };
      })
    );

    res.json(results);
  } catch (error) {
    res.status(500).json({ message: "Помилка завантаження книг" });
  }
});

router.get("/search", async (req, res) => {
  const q = req.query.q || "fiction";

  try {
    const response = await fetch(
      `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&maxResults=24`
    );
    const data = await response.json();
    res.json((data.items || []).map(mapBook));
  } catch (error) {
    res.status(500).json({ message: "Помилка пошуку книг" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const response = await fetch(
      `https://www.googleapis.com/books/v1/volumes/${req.params.id}`
    );
    const item = await response.json();
    res.json(mapBook(item));
  } catch (error) {
    res.status(500).json({ message: "Помилка завантаження книги" });
  }
});

module.exports = router;