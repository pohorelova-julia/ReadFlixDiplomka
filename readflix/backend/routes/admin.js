const express = require("express");
const fs = require("fs");
const path = require("path");
const adminMiddleware = require("../middleware/adminMiddleware");

const router = express.Router();
const dbPath = path.join(__dirname, "../data/db.json");

function readDB() {
    return JSON.parse(fs.readFileSync(dbPath, "utf-8"));
}

function writeDB(data) {
    fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
}

// Усі маршрути захищені adminMiddleware
router.use(adminMiddleware);

// ---------- Користувачі ----------
router.get("/users", (req, res) => {
    const db = readDB();
    const users = db.users.map(u => ({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role || "user",
        createdAt: u.createdAt,
        isProfilePublic: u.isProfilePublic,
        avatar: u.avatar
    }));
    res.json(users);
});

router.patch("/users/:userId/role", (req, res) => {
    const { role } = req.body;
    if (!["user", "admin"].includes(role)) {
        return res.status(400).json({ message: "Некоректна роль" });
    }

    const db = readDB();
    const user = db.users.find(u => u.id === req.params.userId);
    if (!user) {
        return res.status(404).json({ message: "Користувача не знайдено" });
    }

    user.role = role;
    writeDB(db);
    res.json({ message: "Роль оновлено", role: user.role });
});

router.delete("/users/:userId", (req, res) => {
    const db = readDB();
    const userId = req.params.userId;

    // Видаляємо користувача
    db.users = db.users.filter(u => u.id !== userId);

    // Видаляємо пов'язані дані
    db.library = (db.library || []).filter(b => b.userId !== userId);
    db.progress = (db.progress || []).filter(p => p.userId !== userId);
    db.stats = (db.stats || []).filter(s => s.userId !== userId);
    db.notes = (db.notes || []).filter(n => n.userId !== userId);
    db.reminders = (db.reminders || []).filter(r => r.userId !== userId);
    db.comments = (db.comments || []).filter(c => c.userId !== userId);
    db.friendRequests = (db.friendRequests || []).filter(r => r.fromUserId !== userId && r.toUserId !== userId);
    db.friendships = (db.friendships || []).filter(f => f.userId !== userId && f.friendId !== userId);

    writeDB(db);
    res.json({ message: "Користувача та всі його дані видалено" });
});

// ---------- Книги (записи з бібліотек) ----------
router.get("/books", (req, res) => {
    const db = readDB();
    const library = db.library || [];
    const enriched = library.map(book => {
        const owner = db.users.find(u => u.id === book.userId);
        return {
            ...book,
            ownerName: owner ? owner.name : "Невідомий"
        };
    });
    res.json(enriched);
});

router.delete("/books/:bookId", (req, res) => {
    const db = readDB();
    const bookId = req.params.bookId;
    db.library = (db.library || []).filter(b => b.id !== bookId);
    writeDB(db);
    res.json({ message: "Книгу видалено" });
});

// ---------- Коментарі ----------
router.get("/comments", (req, res) => {
    const db = readDB();
    const comments = db.comments || [];
    const enriched = comments.map(c => {
        const user = db.users.find(u => u.id === c.userId);
        return {
            ...c,
            userName: user?.name || "Невідомий",
            userEmail: user?.email || ""
        };
    });
    res.json(enriched);
});

router.delete("/comments/:commentId", (req, res) => {
    const db = readDB();
    const commentId = req.params.commentId;

    // Рекурсивне видалення коментаря та всіх відповідей
    const idsToDelete = new Set([commentId]);
    let found;
    do {
        found = false;
        db.comments.forEach(c => {
            if (c.parentId && idsToDelete.has(c.parentId) && !idsToDelete.has(c.id)) {
                idsToDelete.add(c.id);
                found = true;
            }
        });
    } while (found);

    db.comments = db.comments.filter(c => !idsToDelete.has(c.id));
    writeDB(db);
    res.json({ message: "Коментар видалено" });
});

// ---------- Статистика ----------
router.get("/stats", (req, res) => {
    const db = readDB();
    const totalUsers = db.users.length;
    const totalBooks = (db.library || []).length;
    const totalComments = (db.comments || []).length;
    const totalPagesRead = (db.stats || []).reduce((sum, s) => sum + (s.pages || 0), 0);
    const adminCount = db.users.filter(u => u.role === "admin").length;

    res.json({
        users: totalUsers,
        books: totalBooks,
        comments: totalComments,
        pagesRead: totalPagesRead,
        admins: adminCount
    });
});

module.exports = router;