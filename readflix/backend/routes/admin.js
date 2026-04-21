const express = require("express");
const fs = require("fs");
const path = require("path");
const adminMiddleware = require("../middleware/adminMiddleware");

const router = express.Router();
const dbPath = path.join(__dirname, "../data/db.json");
const configPath = path.join(__dirname, "../data/config.json");

function readDB() {
    return JSON.parse(fs.readFileSync(dbPath, "utf-8"));
}

function writeDB(data) {
    fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
}

function readConfig() {
    try {
        return JSON.parse(fs.readFileSync(configPath, "utf-8"));
    } catch (e) {
        const defaultConfig = {
            achievements: [
                { id: "reader", title: "Reader", description: "Прочитати 100 сторінок", type: "pages", threshold: 100, icon: "📖" },
                { id: "book-hunter", title: "Book Hunter", description: "Прочитати 500 сторінок", type: "pages", threshold: 500, icon: "📚" },
                { id: "archivist", title: "Archivist", description: "Прочитати 2000 сторінок", type: "pages", threshold: 2000, icon: "🏛️" },
                { id: "grand-librarian", title: "Grand Librarian", description: "Прочитати 10000 сторінок", type: "pages", threshold: 10000, icon: "📜" },
                { id: "streak-3", title: "3-Day Streak", description: "Читати 3 дні підряд", type: "streak", threshold: 3, icon: "🔥" },
                { id: "streak-7", title: "7-Day Streak", description: "Читати 7 днів підряд", type: "streak", threshold: 7, icon: "🔥🔥" }
            ]
        };
        fs.writeFileSync(configPath, JSON.stringify(defaultConfig, null, 2));
        return defaultConfig;
    }
}

function writeConfig(data) {
    fs.writeFileSync(configPath, JSON.stringify(data, null, 2));
}

router.use(adminMiddleware);

// ---------- КОРИСТУВАЧІ ----------
router.get("/users", (req, res) => {
    const db = readDB();
    const users = db.users.map(u => ({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role || "user",
        createdAt: u.createdAt,
        isProfilePublic: u.isProfilePublic,
        avatar: u.avatar,
        blockedUntil: u.blockedUntil || null,
        warningsCount: (u.warnings || []).length   // кількість попереджень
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
    if (!user) return res.status(404).json({ message: "Користувача не знайдено" });
    user.role = role;
    writeDB(db);
    res.json({ message: "Роль оновлено", role: user.role });
});

// Блокування користувача
router.patch("/users/:userId/block", (req, res) => {
    const { blockedUntil } = req.body; // ISO рядок або null
    const db = readDB();
    const user = db.users.find(u => u.id === req.params.userId);
    if (!user) {
        return res.status(404).json({ message: "Користувача не знайдено" });
    }

    // Забороняємо адміну блокувати самого себе
    if (req.user.id === user.id) {
        return res.status(400).json({ message: "Не можна заблокувати власний обліковий запис" });
    }

    user.blockedUntil = blockedUntil || null;
    writeDB(db);
    res.json({ message: "Статус блокування оновлено", blockedUntil: user.blockedUntil });
});

router.delete("/users/:userId", (req, res) => {
    const db = readDB();
    const userId = req.params.userId;
    db.users = db.users.filter(u => u.id !== userId);
    db.library = (db.library || []).filter(b => b.userId !== userId);
    db.progress = (db.progress || []).filter(p => p.userId !== userId);
    db.stats = (db.stats || []).filter(s => s.userId !== userId);
    db.notes = (db.notes || []).filter(n => n.userId !== userId);
    db.reminders = (db.reminders || []).filter(r => r.userId !== userId);
    db.comments = (db.comments || []).filter(c => c.userId !== userId);
    db.friendRequests = (db.friendRequests || []).filter(r => r.fromUserId !== userId && r.toUserId !== userId);
    db.friendships = (db.friendships || []).filter(f => f.userId !== userId && f.friendId !== userId);
    db.uploads = (db.uploads || []).filter(u => u.userId !== userId);
    writeDB(db);
    res.json({ message: "Користувача видалено" });
});

// ---------- ПОПЕРЕДЖЕННЯ ----------
// Отримати всі попередження (або для конкретного користувача через query ?userId=...)
router.get("/warnings", (req, res) => {
    const db = readDB();
    const { userId } = req.query;
    let warnings = [];
    if (userId) {
        const user = db.users.find(u => u.id === userId);
        warnings = user?.warnings || [];
    } else {
        db.users.forEach(user => {
            (user.warnings || []).forEach(w => {
                warnings.push({
                    ...w,
                    userName: user.name,
                    userEmail: user.email,
                    userId: user.id
                });
            });
        });
    }
    res.json(warnings);
});

// Додати попередження користувачу за коментар
router.post("/users/:userId/warnings", (req, res) => {
    const db = readDB();
    const { userId } = req.params;
    const { commentId, reason } = req.body;
    const user = db.users.find(u => u.id === userId);
    if (!user) {
        return res.status(404).json({ message: "Користувача не знайдено" });
    }

    if (!user.warnings) user.warnings = [];

    const warning = {
        id: Date.now().toString(),
        commentId: commentId || null,
        reason: reason || "Порушення правил спільноти",
        createdAt: new Date().toISOString(),
        issuedBy: req.user.id // хто видав (адмін)
    };

    user.warnings.push(warning);
    writeDB(db);
    res.status(201).json(warning);
});

// Видалити попередження
router.delete("/users/:userId/warnings/:warningId", (req, res) => {
    const db = readDB();
    const { userId, warningId } = req.params;
    const user = db.users.find(u => u.id === userId);
    if (!user) return res.status(404).json({ message: "Користувача не знайдено" });

    user.warnings = (user.warnings || []).filter(w => w.id !== warningId);
    writeDB(db);
    res.json({ message: "Попередження видалено" });
});

// ---------- КНИГИ ----------
router.get("/books", (req, res) => {
    const db = readDB();
    const library = db.library || [];
    const enriched = library.map(book => {
        const owner = db.users.find(u => u.id === book.userId);
        return { ...book, ownerName: owner?.name || "Невідомий" };
    });
    res.json(enriched);
});

// Оновлення атрибутів книги
router.patch("/books/:bookId", (req, res) => {
    const db = readDB();
    const bookId = req.params.bookId;
    const book = (db.library || []).find(b => b.id === bookId);
    if (!book) {
        return res.status(404).json({ message: "Книгу не знайдено" });
    }

    const { title, author, pages, status, cover } = req.body;
    if (title !== undefined) book.title = title;
    if (author !== undefined) book.author = author;
    if (pages !== undefined) book.pages = Number(pages) || 0;
    if (status !== undefined) {
        const validStatuses = ["in_progress", "completed", "planned"];
        if (validStatuses.includes(status)) {
            book.status = status;
        }
    }
    if (cover !== undefined) book.cover = cover;

    writeDB(db);

    const owner = db.users.find(u => u.id === book.userId);
    const enriched = { ...book, ownerName: owner?.name || "Невідомий" };
    res.json(enriched);
});

router.delete("/books/:bookId", (req, res) => {
    const db = readDB();
    db.library = (db.library || []).filter(b => b.id !== req.params.bookId);
    writeDB(db);
    res.json({ message: "Книгу видалено" });
});

// ---------- КОМЕНТАРІ ----------
router.get("/comments", (req, res) => {
    const db = readDB();
    const comments = db.comments || [];
    const enriched = comments.map(c => {
        const user = db.users.find(u => u.id === c.userId);
        return { ...c, userName: user?.name, userEmail: user?.email };
    });
    res.json(enriched);
});

router.delete("/comments/:commentId", (req, res) => {
    const db = readDB();
    const commentId = req.params.commentId;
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

// ---------- СТАТИСТИКА (щоденна) ----------
router.get("/stats", (req, res) => {
    const db = readDB();
    const stats = db.stats || [];
    const enriched = stats.map(s => {
        const user = db.users.find(u => u.id === s.userId);
        return { ...s, userName: user?.name };
    });
    res.json(enriched);
});

router.delete("/stats/:statId", (req, res) => {
    const db = readDB();
    db.stats = (db.stats || []).filter(s => s.id !== req.params.statId);
    writeDB(db);
    res.json({ message: "Статистику видалено" });
});

// ---------- НАГАДУВАННЯ ----------
router.get("/reminders", (req, res) => {
    const db = readDB();
    const reminders = db.reminders || [];
    const enriched = reminders.map(r => {
        const user = db.users.find(u => u.id === r.userId);
        return { ...r, userName: user?.name };
    });
    res.json(enriched);
});

router.delete("/reminders/:reminderId", (req, res) => {
    const db = readDB();
    db.reminders = (db.reminders || []).filter(r => r.id !== req.params.reminderId);
    writeDB(db);
    res.json({ message: "Нагадування видалено" });
});

// ---------- ДРУЗІ ----------
router.get("/friends", (req, res) => {
    const db = readDB();
    const friendships = db.friendships || [];
    const enriched = friendships.map(f => {
        const u1 = db.users.find(u => u.id === f.userId);
        const u2 = db.users.find(u => u.id === f.friendId);
        return { ...f, user1Name: u1?.name, user2Name: u2?.name };
    });
    res.json(enriched);
});

router.delete("/friends/:friendshipId", (req, res) => {
    const db = readDB();
    db.friendships = (db.friendships || []).filter(f => f.id !== req.params.friendshipId);
    writeDB(db);
    res.json({ message: "Дружбу видалено" });
});

// ---------- ЗАВАНТАЖЕНІ ФАЙЛИ ----------
router.get("/uploads", (req, res) => {
    const db = readDB();
    const uploads = db.uploads || [];
    const enriched = uploads.map(u => {
        const user = db.users.find(usr => usr.id === u.userId);
        return { ...u, userName: user?.name };
    });
    res.json(enriched);
});

router.delete("/uploads/:uploadId", (req, res) => {
    const db = readDB();
    const upload = (db.uploads || []).find(u => u.id === req.params.uploadId);
    if (upload) {
        try {
            const filePath = path.join(__dirname, "../../frontend/public", upload.path);
            if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        } catch (err) { console.error(err); }
    }
    db.uploads = (db.uploads || []).filter(u => u.id !== req.params.uploadId);
    writeDB(db);
    res.json({ message: "Файл видалено" });
});

// ---------- ЗАГАЛЬНА СТАТИСТИКА ----------
router.get("/summary", (req, res) => {
    const db = readDB();
    res.json({
        users: db.users.length,
        books: (db.library || []).length,
        comments: (db.comments || []).length,
        pagesRead: (db.stats || []).reduce((sum, s) => sum + (s.pages || 0), 0),
        admins: db.users.filter(u => u.role === "admin").length,
        reminders: (db.reminders || []).length,
        friendships: (db.friendships || []).length
    });
});

// ---------- КОНФІГУРАЦІЯ ДОСЯГНЕНЬ ----------
router.get("/config/achievements", (req, res) => {
    const config = readConfig();
    res.json(config.achievements);
});

router.post("/config/achievements", (req, res) => {
    const config = readConfig();
    const newAchievement = {
        id: Date.now().toString(),
        ...req.body,
        threshold: Number(req.body.threshold) || 0
    };
    config.achievements.push(newAchievement);
    writeConfig(config);
    res.status(201).json(newAchievement);
});

router.put("/config/achievements/:id", (req, res) => {
    const config = readConfig();
    const index = config.achievements.findIndex(a => a.id === req.params.id);
    if (index === -1) return res.status(404).json({ message: "Досягнення не знайдено" });
    config.achievements[index] = { ...config.achievements[index], ...req.body, id: req.params.id };
    writeConfig(config);
    res.json(config.achievements[index]);
});

router.delete("/config/achievements/:id", (req, res) => {
    const config = readConfig();
    config.achievements = config.achievements.filter(a => a.id !== req.params.id);
    writeConfig(config);
    res.json({ message: "Досягнення видалено" });
});

module.exports = router;