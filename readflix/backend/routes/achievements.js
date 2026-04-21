const express = require("express");
const fs = require("fs");
const path = require("path");
const auth = require("../middleware/authMiddleware");

const router = express.Router();
const dbPath = path.join(__dirname, "../data/db.json");
const configPath = path.join(__dirname, "../data/config.json");

function readDB() {
  return JSON.parse(fs.readFileSync(dbPath, "utf-8"));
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

function calculateStreak(stats) {
  if (!stats.length) return 0;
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

router.get("/", auth, (req, res) => {
  const db = readDB();
  const config = readConfig();
  const stats = (db.stats || []).filter((s) => s.userId === req.user.id);

  const totalPages = stats.reduce((sum, item) => sum + (item.pages || 0), 0);
  const streak = calculateStreak(stats);

  const achievements = config.achievements.map(ach => {
    let unlocked = false;
    if (ach.type === "pages") {
      unlocked = totalPages >= ach.threshold;
    } else if (ach.type === "streak") {
      unlocked = streak >= ach.threshold;
    }
    return {
      ...ach,
      unlocked
    };
  });

  res.json({
    totalPages,
    streak,
    level: Math.floor(totalPages / 100) + 1,
    achievements
  });
});

module.exports = router;