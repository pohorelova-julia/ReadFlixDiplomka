// backend/routes/users.js
const express = require("express");
const fs = require("fs");
const path = require("path");
const router = express.Router();

const dbPath = path.join(__dirname, "../data/db.json");

function readDB() {
    try {
        const data = fs.readFileSync(dbPath, "utf-8");
        const db = JSON.parse(data);
        // Гарантуємо наявність усіх необхідних масивів
        db.users = db.users || [];
        db.stats = db.stats || [];
        db.library = db.library || [];
        db.progress = db.progress || [];
        return db;
    } catch (error) {
        console.error("Помилка читання бази даних:", error);
        // Повертаємо порожню структуру, щоб уникнути падіння
        return { users: [], stats: [], library: [], progress: [] };
    }
}

// Допоміжна функція підрахунку серії (така ж, як в achievements.js)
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

        // Статистика читання
        const stats = db.stats.filter(s => s.userId === userId);
        const totalPages = stats.reduce((sum, s) => sum + (s.pages || 0), 0);
        const streak = calculateStreak(stats);
        const level = Math.floor(totalPages / 100) + 1;

        // Досягнення
        const achievements = [
            {
                id: "reader",
                title: "Reader",
                unlocked: totalPages >= 100,
                description: "Прочитати 100 сторінок"
            },
            {
                id: "book-hunter",
                title: "Book Hunter",
                unlocked: totalPages >= 500,
                description: "Прочитати 500 сторінок"
            },
            {
                id: "archivist",
                title: "Archivist",
                unlocked: totalPages >= 2000,
                description: "Прочитати 2000 сторінок"
            },
            {
                id: "grand-librarian",
                title: "Grand Librarian",
                unlocked: totalPages >= 10000,
                description: "Прочитати 10000 сторінок"
            },
            {
                id: "streak-3",
                title: "3-Day Streak",
                unlocked: streak >= 3,
                description: "Читати 3 дні підряд"
            },
            {
                id: "streak-7",
                title: "7-Day Streak",
                unlocked: streak >= 7,
                description: "Читати 7 днів підряд"
            }
        ];

        // Кількість книг за статусами
        const library = db.library.filter(b => b.userId === userId);
        const bookCounts = {
            total: library.length,
            in_progress: library.filter(b => (b.status || "in_progress") === "in_progress").length,
            completed: library.filter(b => b.status === "completed").length,
            planned: library.filter(b => b.status === "planned").length,
        };

        // Підрахунок прочитаних сторінок у завершених книгах (опціонально)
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
            totalPages,
            streak,
            level,
            achievements,
            bookCounts,
            completedPagesRead,
        };

        res.json(publicProfile);
    } catch (error) {
        console.error("Помилка отримання профілю:", error);
        res.status(500).json({ message: "Внутрішня помилка сервера" });
    }
});

module.exports = router;