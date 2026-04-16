// backend/routes/avatar.js
const express = require("express");
const fs = require("fs");
const path = require("path");
const multer = require("multer");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();
const dbPath = path.join(__dirname, "../data/db.json");
const uploadDir = path.join(__dirname, "../../frontend/public/uploads/avatars");

// Створюємо папку для аватарів, якщо немає
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadDir),
    filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname);
        const uniqueName = `avatar-${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
        cb(null, uniqueName);
    },
});

const fileFilter = (_req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
        cb(null, true);
    } else {
        cb(new Error("Тільки зображення дозволені"), false);
    }
};

const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
    fileFilter,
});

function readDB() {
    return JSON.parse(fs.readFileSync(dbPath, "utf-8"));
}

function writeDB(data) {
    fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
}

// POST /api/avatar - завантажити аватар
router.post("/", authMiddleware, upload.single("avatar"), (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: "Файл не завантажено" });
        }

        const db = readDB();
        const user = db.users.find((u) => u.id === req.user.id);
        if (!user) {
            return res.status(404).json({ message: "Користувача не знайдено" });
        }

        // Видалити старий аватар, якщо є
        if (user.avatar) {
            const oldPath = path.join(__dirname, "../../frontend/public", user.avatar);
            if (fs.existsSync(oldPath)) {
                fs.unlinkSync(oldPath);
            }
        }

        const avatarUrl = `/uploads/avatars/${req.file.filename}`;
        user.avatar = avatarUrl;
        writeDB(db);

        res.json({ avatar: avatarUrl });
    } catch (error) {
        console.error("Помилка завантаження аватара:", error);
        res.status(500).json({ message: "Помилка сервера" });
    }
});

// DELETE /api/avatar - видалити аватар
router.delete("/", authMiddleware, (req, res) => {
    try {
        const db = readDB();
        const user = db.users.find((u) => u.id === req.user.id);
        if (!user) {
            return res.status(404).json({ message: "Користувача не знайдено" });
        }

        if (user.avatar) {
            const filePath = path.join(__dirname, "../../frontend/public", user.avatar);
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }
            user.avatar = null;
            writeDB(db);
        }

        res.json({ message: "Аватар видалено" });
    } catch (error) {
        console.error("Помилка видалення аватара:", error);
        res.status(500).json({ message: "Помилка сервера" });
    }
});

module.exports = router;