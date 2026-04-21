const jwt = require("jsonwebtoken");
const fs = require("fs");
const path = require("path");
const dbPath = path.join(__dirname, "../data/db.json");

module.exports = function (req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({ message: "Немає токена" });
  }

  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;

    // Перевірка блокування
    const db = JSON.parse(fs.readFileSync(dbPath, "utf-8"));
    const user = db.users.find(u => u.id === req.user.id);
    if (!user) {
      return res.status(401).json({ message: "Користувача не знайдено" });
    }

    const now = new Date();
    if (user.blockedUntil && new Date(user.blockedUntil) > now) {
      return res.status(403).json({
        message: `Ваш обліковий запис заблоковано до ${new Date(user.blockedUntil).toLocaleString()}`
      });
    }

    // Якщо блокування минуло, автоматично знімаємо
    if (user.blockedUntil && new Date(user.blockedUntil) <= now) {
      user.blockedUntil = null;
      fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));
    }

    next();
  } catch (err) {
    return res.status(401).json({ message: "Недійсний токен" });
  }
};