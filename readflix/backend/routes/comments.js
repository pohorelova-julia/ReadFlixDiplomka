// backend/routes/comments.js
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

// Отримати всі коментарі для конкретної книги
router.get("/:bookId", async (req, res) => {
    const db = readDB();
    const comments = db.comments?.filter(c => c.bookId === req.params.bookId) || [];

    // Збагачуємо коментарі іменами користувачів, статусом публічності та аватаром
    const enriched = comments.map(c => {
        const user = db.users.find(u => u.id === c.userId);
        return {
            ...c,
            userName: user?.name || "Невідомий користувач",
            isProfilePublic: user?.isProfilePublic !== false,
            avatar: user?.isProfilePublic !== false ? user.avatar : null
        };
    });

    // Групуємо у дерево (кореневі коментарі + replies)
    const commentMap = {};
    const roots = [];

    enriched.forEach(c => {
        c.replies = [];
        commentMap[c.id] = c;
    });

    enriched.forEach(c => {
        if (c.parentId) {
            const parent = commentMap[c.parentId];
            if (parent) {
                parent.replies.push(c);
            } else {
                roots.push(c);
            }
        } else {
            roots.push(c);
        }
    });

    // Сортування за датою (новіші зверху)
    const sortByDate = (a, b) => new Date(b.createdAt) - new Date(a.createdAt);
    roots.sort(sortByDate);
    roots.forEach(root => {
        root.replies.sort(sortByDate);
    });

    res.json(roots);
});

// Додати новий коментар або відповідь
router.post("/", auth, (req, res) => {
    const { bookId, text, parentId } = req.body;
    if (!bookId || !text?.trim()) {
        return res.status(400).json({ message: "bookId і текст коментаря обов'язкові" });
    }

    const db = readDB();
    if (!db.comments) db.comments = [];

    const comment = {
        id: Date.now().toString(),
        bookId,
        userId: req.user.id,
        text: text.trim(),
        parentId: parentId || null,
        createdAt: new Date().toISOString(),
        updatedAt: null
    };

    db.comments.push(comment);
    writeDB(db);

    const user = db.users.find(u => u.id === req.user.id);
    res.status(201).json({
        ...comment,
        userName: user?.name || req.user.name,
        isProfilePublic: user?.isProfilePublic !== false,
        avatar: user?.isProfilePublic !== false ? user.avatar : null
    });
});

// Оновити коментар (тільки автор)
router.patch("/:id", auth, (req, res) => {
    const { text } = req.body;
    if (!text?.trim()) {
        return res.status(400).json({ message: "Текст коментаря не може бути порожнім" });
    }

    const db = readDB();
    const comment = db.comments?.find(
        c => c.id === req.params.id && c.userId === req.user.id
    );

    if (!comment) {
        return res.status(404).json({ message: "Коментар не знайдено або немає прав" });
    }

    comment.text = text.trim();
    comment.updatedAt = new Date().toISOString();
    writeDB(db);

    const user = db.users.find(u => u.id === req.user.id);
    res.json({
        ...comment,
        userName: user?.name || req.user.name,
        isProfilePublic: user?.isProfilePublic !== false,
        avatar: user?.isProfilePublic !== false ? user.avatar : null
    });
});

// Видалити коментар (тільки автор)
router.delete("/:id", auth, (req, res) => {
    const db = readDB();
    const commentIndex = db.comments?.findIndex(
        c => c.id === req.params.id && c.userId === req.user.id
    );

    if (commentIndex === -1 || commentIndex === undefined) {
        return res.status(404).json({ message: "Коментар не знайдено або немає прав" });
    }

    const idsToDelete = new Set([req.params.id]);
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

    res.json({ success: true });
});

module.exports = router;