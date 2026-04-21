// backend/routes/users.js
const express = require("express");
const fs = require("fs");
const path = require("path");
const authMiddleware = require("../middleware/authMiddleware");
const router = express.Router();

const dbPath = path.join(__dirname, "../data/db.json");

function readDB() {
    try {
        const data = fs.readFileSync(dbPath, "utf-8");
        const db = JSON.parse(data);
        db.users = db.users || [];
        db.stats = db.stats || [];
        db.library = db.library || [];
        db.progress = db.progress || [];
        return db;
    } catch (error) {
        console.error("Помилка читання бази даних:", error);
        return { users: [], stats: [], library: [], progress: [] };
    }
}

function writeDB(data) {
    fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
}

function calculateStreak(stats) {
    if (!stats || !stats.length) return 0;
    const activeDates = new Set(stats.filter(s => s.pages > 0).map(s => s.date));
    if (activeDates.size === 0) return 0;
    const lastActiveDate = [...activeDates].sort().reverse()[0];
    const lastActive = new Date(lastActiveDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    lastActive.setHours(0, 0, 0, 0);
    const diffDays = Math.floor((today - lastActive) / (1000 * 60 * 60 * 24));
    if (diffDays > 1) return 0;
    let streak = 0;
    let cursor = new Date(lastActive);
    while (true) {
        const iso = cursor.toISOString().slice(0, 10);
        if (activeDates.has(iso)) {
            streak++;
            cursor.setDate(cursor.getDate() - 1);
        } else {
            break;
        }
    }
    return streak;
}

// GET /api/users/:userId/profile
router.get("/:userId/profile", (req, res) => {
    try {
        const { userId } = req.params;
        const db = readDB();

        const user = db.users.find(u => u.id === userId);
        if (!user) {
            return res.status(404).json({ message: "Користувача не знайдено" });
        }

        // Перевірка авторизації для закритого профілю
        const authHeader = req.headers.authorization;
        let currentUserId = null;
        if (authHeader && authHeader.startsWith("Bearer ")) {
            try {
                const token = authHeader.split(" ")[1];
                const jwt = require("jsonwebtoken");
                const decoded = jwt.verify(token, process.env.JWT_SECRET);
                currentUserId = decoded.id;
            } catch (e) {
                // токен невалідний - ігноруємо, вважаємо неавторизованим
            }
        }

        const isOwner = currentUserId === userId;

        // Якщо профіль закритий і це не власник — забороняємо перегляд
        if (!user.isProfilePublic && !isOwner) {
            return res.status(403).json({ message: "Профіль користувача закритий" });
        }

        const stats = db.stats.filter(s => s.userId === userId);
        const totalPages = stats.reduce((sum, s) => sum + (s.pages || 0), 0);
        const streak = calculateStreak(stats);
        const level = Math.floor(totalPages / 100) + 1;

        // Досягнення – використовуємо конфіг, якщо потрібно (спрощено)
        const achievements = [
            { id: "reader", title: "Reader", unlocked: totalPages >= 100, description: "Прочитати 100 сторінок" },
            { id: "book-hunter", title: "Book Hunter", unlocked: totalPages >= 500, description: "Прочитати 500 сторінок" },
            { id: "archivist", title: "Archivist", unlocked: totalPages >= 2000, description: "Прочитати 2000 сторінок" },
            { id: "grand-librarian", title: "Grand Librarian", unlocked: totalPages >= 10000, description: "Прочитати 10000 сторінок" },
            { id: "streak-3", title: "3-Day Streak", unlocked: streak >= 3, description: "Читати 3 дні підряд" },
            { id: "streak-7", title: "7-Day Streak", unlocked: streak >= 7, description: "Читати 7 днів підряд" }
        ];

        const library = db.library.filter(b => b.userId === userId);
        const bookCounts = {
            total: library.length,
            in_progress: library.filter(b => (b.status || "in_progress") === "in_progress").length,
            completed: library.filter(b => b.status === "completed").length,
            planned: library.filter(b => b.status === "planned").length,
        };

        let completedPagesRead = 0;
        library.forEach(book => {
            if (book.status === "completed") {
                const progress = db.progress.find(
                    p => p.userId === userId && p.bookId === (book.googleBooksId || book.id)
                );
                completedPagesRead += progress?.pagesRead || 0;
            }
        });

        const publicProfile = {
            id: user.id,
            name: user.name,
            createdAt: user.createdAt,
            avatar: user.avatar || null,
            totalPages,
            streak,
            level,
            achievements,
            bookCounts,
            completedPagesRead,
        };

        // Для власника додаємо додаткові поля
        if (isOwner) {
            publicProfile.email = user.email;
            publicProfile.isProfilePublic = user.isProfilePublic;
        }

        res.json(publicProfile);
    } catch (error) {
        console.error("Помилка отримання профілю:", error);
        res.status(500).json({ message: "Внутрішня помилка сервера" });
    }
});

// PATCH /api/users/profile/settings - зміна налаштувань приватності
router.patch("/profile/settings", authMiddleware, (req, res) => {
    try {
        const { isProfilePublic } = req.body;
        if (typeof isProfilePublic !== "boolean") {
            return res.status(400).json({ message: "Некоректне значення isProfilePublic" });
        }

        const db = readDB();
        const user = db.users.find(u => u.id === req.user.id);
        if (!user) {
            return res.status(404).json({ message: "Користувача не знайдено" });
        }

        user.isProfilePublic = isProfilePublic;
        writeDB(db);

        res.json({ isProfilePublic: user.isProfilePublic });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Помилка оновлення налаштувань" });
    }
});

// ---------- НОВИЙ МАРШРУТ: Отримати попередження поточного користувача ----------
router.get("/me/warnings", authMiddleware, (req, res) => {
    const db = readDB();
    const user = db.users.find(u => u.id === req.user.id);
    if (!user) return res.status(404).json({ message: "Користувача не знайдено" });
    res.json(user.warnings || []);
});

module.exports = router;