// backend/routes/recommendations.js
const express = require("express");
const fs = require("fs");
const path = require("path");
const auth = require("../middleware/authMiddleware");

const router = express.Router();
const dbPath = path.join(__dirname, "../data/db.json");

function readDB() {
    return JSON.parse(fs.readFileSync(dbPath, "utf-8"));
}

async function fetchBooksByCategory(category, maxResults = 10) {
    try {
        const query = `subject:${encodeURIComponent(category)}`;
        const url = `https://www.googleapis.com/books/v1/volumes?q=${query}&maxResults=${maxResults}&orderBy=relevance`;
        const response = await fetch(url);
        const data = await response.json();
        if (!data.items) return [];
        return data.items.map(item => ({
            id: item.id,
            title: item.volumeInfo?.title || "Без назви",
            authors: item.volumeInfo?.authors || ["Невідомий автор"],
            cover: item.volumeInfo?.imageLinks?.thumbnail || "https://via.placeholder.com/128x190?text=No+Cover",
            categories: item.volumeInfo?.categories || [],
            pageCount: item.volumeInfo?.pageCount || 0,
            previewLink: item.volumeInfo?.previewLink || "",
        }));
    } catch (error) {
        console.error(`Помилка завантаження категорії ${category}:`, error);
        return [];
    }
}

router.get("/", auth, async (req, res) => {
    const db = readDB();
    const userId = req.user.id;
    const userBooks = db.library?.filter(book => book.userId === userId) || [];

    if (userBooks.length === 0) {
        const defaultBooks = await fetchBooksByCategory("bestsellers", 12);
        return res.json({ recommendations: defaultBooks, source: "default" });
    }

    const categoryCount = {};
    for (const book of userBooks) {
        if (book.googleBooksId) {
            try {
                const response = await fetch(`https://www.googleapis.com/books/v1/volumes/${book.googleBooksId}`);
                const data = await response.json();
                const cats = data.volumeInfo?.categories || [];
                cats.forEach(cat => {
                    const normalized = cat.trim();
                    categoryCount[normalized] = (categoryCount[normalized] || 0) + 1;
                });
            } catch (err) {
                console.error(`Не вдалося завантажити категорії для ${book.title}`);
            }
        }
    }

    let topCategories = Object.keys(categoryCount).sort((a,b) => categoryCount[b]-categoryCount[a]);
    if (topCategories.length === 0) {
        topCategories = ["fiction", "science", "history", "fantasy"];
    } else {
        topCategories = topCategories.slice(0, 3);
    }

    const recommendationsByCat = {};
    for (const cat of topCategories) {
        const books = await fetchBooksByCategory(cat, 6);
        recommendationsByCat[cat] = books;
    }

    res.json({ recommendationsByCat, source: "personalized", topCategories });
});

module.exports = router;