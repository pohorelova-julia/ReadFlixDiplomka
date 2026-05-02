const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const fs = require("fs");
const path = require("path");
const authMiddleware = require("../middleware/authMiddleware");
const passport = require("passport");   // імпортуємо нагорі

const router = express.Router();
const dbPath = path.join(__dirname, "../data/db.json");

function readDb() {
  return JSON.parse(fs.readFileSync(dbPath, "utf-8"));
}

function writeDb(data) {
  fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
}

// Реєстрація
router.post("/register", async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: "Заповни всі поля" });
  }

  const db = readDb();

  const existingUser = db.users.find(
      (u) => u.email.toLowerCase() === email.toLowerCase()
  );

  if (existingUser) {
    return res.status(400).json({ message: "Користувач уже існує" });
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = {
    id: Date.now().toString(),
    name,
    email,
    password: hashedPassword,
    createdAt: new Date().toISOString(),
    isProfilePublic: true,
    avatar: null,
    role: "user",
    blockedUntil: null,
    warnings: []
  };

  db.users.push(user);
  writeDb(db);

  const token = jwt.sign(
      { id: user.id, email: user.email, name: user.name, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
  );

  res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
      isProfilePublic: user.isProfilePublic,
      avatar: user.avatar,
      role: user.role,
      blockedUntil: user.blockedUntil,
      warnings: user.warnings
    }
  });
});

// Логін
router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  const db = readDb();
  const user = db.users.find(
      (u) => u.email.toLowerCase() === email.toLowerCase()
  );

  if (!user) {
    return res.status(400).json({ message: "Користувача не знайдено" });
  }

  const isMatch = await bcrypt.compare(password, user.password);

  if (!isMatch) {
    return res.status(400).json({ message: "Невірний пароль" });
  }

  // Перевірка блокування перед видачею токена
  if (user.blockedUntil && new Date(user.blockedUntil) > new Date()) {
    return res.status(403).json({
      message: `Ваш обліковий запис заблоковано до ${new Date(user.blockedUntil).toLocaleString()}`
    });
  }

  const token = jwt.sign(
      { id: user.id, email: user.email, name: user.name, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
  );

  res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
      isProfilePublic: user.isProfilePublic,
      avatar: user.avatar,
      role: user.role,
      blockedUntil: user.blockedUntil,
      warnings: user.warnings
    }
  });
});

// Отримання даних поточного користувача
router.get("/me", authMiddleware, (req, res) => {
  const db = readDb();
  const user = db.users.find(u => u.id === req.user.id);
  if (!user) return res.status(404).json({ message: "User not found" });
  res.json({
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
    isProfilePublic: user.isProfilePublic,
    avatar: user.avatar,
    role: user.role,
    blockedUntil: user.blockedUntil,
    warnings: user.warnings
  });
});

// ========== Google OAuth ==========
// Запуск Google OAuth2
router.get('/google',
    passport.authenticate('google', { scope: ['profile', 'email'] })
);

// Callback після дозволу
router.get('/google/callback',
    passport.authenticate('google', { session: false, failureRedirect: '/login' }),
    (req, res) => {
      const user = req.user;
      const token = jwt.sign(
          { id: user.id, email: user.email, name: user.name, role: user.role, blockedUntil: user.blockedUntil },
          process.env.JWT_SECRET,
          { expiresIn: '7d' }
      );
      const redirectUrl = `http://localhost:5173/oauth-success?token=${token}&user=${encodeURIComponent(JSON.stringify(user))}`;
      res.redirect(redirectUrl);
    }
);

module.exports = router;   // <-- тепер це в самому кінці