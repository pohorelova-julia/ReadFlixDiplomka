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
  }
});

const upload = multer({ storage });

function readDB() {
  return JSON.parse(fs.readFileSync(dbPath, "utf-8"));
}

function writeDB(data) {
  fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
}

router.get("/", auth, (req, res) => {
  const db = readDB();
  const uploads = (db.uploads || []).filter((item) => item.userId === req.user.id);
  res.json(uploads);
});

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
    createdAt: new Date().toISOString()
  };

  if (!db.uploads) db.uploads = [];
  db.uploads.push(fileRecord);

  writeDB(db);
  res.json(fileRecord);
});

module.exports = router;