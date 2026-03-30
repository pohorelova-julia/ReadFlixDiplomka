const express = require("express");
const fs = require("fs");
const path = require("path");
const auth = require("../middleware/authMiddleware");

const router = express.Router();
const dbPath = path.join(__dirname, "../data/db.json");

function readDB() {
  return JSON.parse(fs.readFileSync(dbPath, "utf-8"));
}

function calculateStreak(stats) {
  if (!stats.length) return 0;

  const dates = [...new Set(stats.map((s) => s.date))].sort().reverse();

  let streak = 0;
  const today = new Date();
  let cursor = new Date(today);

  for (let i = 0; i < 365; i++) {
    const iso = cursor.toISOString().slice(0, 10);
    if (dates.includes(iso)) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }

  return streak;
}

router.get("/", auth, (req, res) => {
  const db = readDB();
  const stats = (db.stats || []).filter((s) => s.userId === req.user.id);

  const totalPages = stats.reduce((sum, item) => sum + item.pages, 0);
  const streak = calculateStreak(stats);

  const achievements = [
    {
      id: "reader",
      title: "Reader",
      unlocked: totalPages >= 100,
      description: "Прочитати 100 сторінок"
    },
    {
      id: "book-hunter",
      title: "Book Hunter",
      unlocked: totalPages >= 500,
      description: "Прочитати 500 сторінок"
    },
    {
      id: "archivist",
      title: "Archivist",
      unlocked: totalPages >= 2000,
      description: "Прочитати 2000 сторінок"
    },
    {
      id: "grand-librarian",
      title: "Grand Librarian",
      unlocked: totalPages >= 10000,
      description: "Прочитати 10000 сторінок"
    },
    {
      id: "streak-3",
      title: "3-Day Streak",
      unlocked: streak >= 3,
      description: "Читати 3 дні підряд"
    },
    {
      id: "streak-7",
      title: "7-Day Streak",
      unlocked: streak >= 7,
      description: "Читати 7 днів підряд"
    }
  ];

  res.json({
    totalPages,
    streak,
    level: Math.floor(totalPages / 100) + 1,
    achievements
  });
});

module.exports = router;