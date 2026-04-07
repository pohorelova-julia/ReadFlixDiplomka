// backend/routes/uploads.js
const express = require("express");
const fs = require("fs");
const path = require("path");
const multer = require("multer");
const auth = require("../middleware/authMiddleware");

// Для автоматичної генерації обкладинки з PDF (опціонально)
// const { fromPath } = require("pdf2pic");

const router = express.Router();
const dbPath = path.join(__dirname, "../data/db.json");
const uploadDir = path.join(__dirname, "../../frontend/public/uploads");

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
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

// GET /api/uploads – список завантажень користувача
router.get("/", auth, (req, res) => {
  const db = readDB();
  const uploads = (db.uploads || []).filter((item) => item.userId === req.user.id);
  res.json(uploads);
});

// POST /api/uploads – просте завантаження (без бібліотеки)
router.post("/", auth, upload.single("bookFile"), (req, res) => {
  if (!req.file) return res.status(400).json({ message: "Файл не завантажено" });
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

// POST /api/uploads/upload-pdf – завантаження PDF + створення запису в бібліотеці
router.post("/upload-pdf", auth, upload.fields([
  { name: "file", maxCount: 1 },
  { name: "cover", maxCount: 1 }
]), async (req, res) => {
  try {
    const { title, author, pages } = req.body;
    if (!title || !author) {
      return res.status(400).json({ message: "Назва та автор обов'язкові" });
    }
    const pdfFile = req.files?.file?.[0];
    if (!pdfFile) {
      return res.status(400).json({ message: "PDF файл не завантажено" });
    }

    const db = readDB();
    if (!db.library) db.library = [];

    const filePath = `/uploads/${pdfFile.filename}`;
    let coverPath = "";

    // 1. Якщо користувач завантажив обкладинку – використовуємо її
    if (req.files?.cover?.[0]) {
      coverPath = `/uploads/${req.files.cover[0].filename}`;
    }
    // 2. Інакше – спроба згенерувати з першої сторінки PDF (опціонально)

    else {
      try {
        const pdfPath = path.join(uploadDir, pdfFile.filename);
        const options = {
          density: 100,
          saveFilename: `${path.parse(pdfFile.filename).name}-cover`,
          savePath: uploadDir,
          format: "png",
          width: 300,
          height: 450
        };
        const convert = fromPath(pdfPath, options);
        const page = await convert(1);
        if (page && page.path) {
          coverPath = `/uploads/${path.basename(page.path)}`;
        }
      } catch (genErr) {
        console.error("Не вдалося згенерувати обкладинку:", genErr);
      }
    }


    const newBook = {
      id: Date.now().toString(),
      userId: req.user.id,
      title: title.trim(),
      author: author.trim(),
      pages: Number(pages) || 0,
      type: "pdf",
      progress: 0,
      cover: coverPath,
      filePath,
      createdAt: new Date().toISOString(),
    };

    db.library.push(newBook);
    writeDB(db);

    // Додаємо записи в uploads (для історії)
    if (!db.uploads) db.uploads = [];
    db.uploads.push({
      id: Date.now().toString() + "-pdf",
      userId: req.user.id,
      filename: pdfFile.filename,
      originalname: pdfFile.originalname,
      mimetype: pdfFile.mimetype,
      path: filePath,
      createdAt: new Date().toISOString(),
    });
    if (coverPath) {
      const coverOriginal = req.files?.cover?.[0]?.originalname || "auto-cover.png";
      db.uploads.push({
        id: Date.now().toString() + "-cover",
        userId: req.user.id,
        filename: path.basename(coverPath),
        originalname: coverOriginal,
        mimetype: "image/png",
        path: coverPath,
        createdAt: new Date().toISOString(),
      });
    }
    writeDB(db);

    res.json(newBook);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Помилка завантаження книги" });
  }
});

module.exports = router;