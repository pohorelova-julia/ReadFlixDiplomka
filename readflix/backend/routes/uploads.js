// backend/routes/uploads.js
const express = require("express");
const fs = require("fs");
const path = require("path");
const multer = require("multer");
const auth = require("../middleware/authMiddleware");

const router = express.Router();
const dbPath = path.join(__dirname, "../data/db.json");
const uploadDir = path.join(__dirname, "../../frontend/public/uploads");

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (_req, _file, cb) {
    cb(null, uploadDir);
  },
  filename: function (_req, file, cb) {
    const cleanName = `${Date.now()}-${file.originalname.replace(/\s+/g, "_")}`;
    cb(null, cleanName);
  },
});

const upload = multer({ storage });

function readDB() {
  return JSON.parse(fs.readFileSync(dbPath, "utf-8"));
}

function writeDB(data) {
  fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
}

// Отримати список завантажених файлів (не використовується в Library, але залишаємо)
router.get("/", auth, (req, res) => {
  const db = readDB();
  const uploads = (db.uploads || []).filter((item) => item.userId === req.user.id);
  res.json(uploads);
});

// Старий ендпоінт для простого завантаження (без додавання в бібліотеку)
router.post("/", auth, upload.single("bookFile"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: "Файл не завантажено" });
  }

  const db = readDB();

  const fileRecord = {
    id: Date.now().toString(),
    userId: req.user.id,
    filename: req.file.filename,
    originalname: req.file.originalname,
    mimetype: req.file.mimetype,
    path: `/uploads/${req.file.filename}`,
    createdAt: new Date().toISOString(),
  };

  if (!db.uploads) db.uploads = [];
  db.uploads.push(fileRecord);
  writeDB(db);
  res.json(fileRecord);
});

// НОВИЙ ЕНДПОІНТ: завантаження PDF + створення запису в бібліотеці
router.post("/upload-pdf", auth, upload.single("file"), async (req, res) => {
  try {
    const { title, author, pages } = req.body;

    if (!title || !author) {
      return res.status(400).json({ message: "Назва та автор обов'язкові" });
    }
    if (!req.file) {
      return res.status(400).json({ message: "Файл не завантажено" });
    }

    const db = readDB();
    if (!db.library) db.library = [];

    const filePath = `/uploads/${req.file.filename}`;

    const newBook = {
      id: Date.now().toString(),
      userId: req.user.id,
      title: title.trim(),
      author: author.trim(),
      pages: Number(pages) || 0,
      type: "pdf",                       // для розрізнення
      progress: 0,
      cover: "",                         // можна додати генерацію обкладинки з PDF
      filePath,                          // шлях до PDF
      createdAt: new Date().toISOString(),
    };

    db.library.push(newBook);
    writeDB(db);

    // Також зберігаємо в uploads, якщо потрібно
    if (!db.uploads) db.uploads = [];
    db.uploads.push({
      id: Date.now().toString() + "-upload",
      userId: req.user.id,
      filename: req.file.filename,
      originalname: req.file.originalname,
      mimetype: req.file.mimetype,
      path: filePath,
      createdAt: new Date().toISOString(),
    });
    writeDB(db);

    res.json(newBook);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Помилка завантаження книги" });
  }
});

module.exports = router;