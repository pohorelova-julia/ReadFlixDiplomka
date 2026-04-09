const express = require("express");
const fs = require("fs");
const path = require("path");
const auth = require("../middleware/authMiddleware");

const router = express.Router();
const dbPath = path.join(__dirname, "../data/db.json");

function readDB() {
  return JSON.parse(fs.readFileSync(dbPath, "utf-8"));
}

// Коректний підрахунок безперервних днів читання
function calculateStreak(stats) {
  if (!stats.length) return 0;

  // Унікальні дати активності (pages > 0)
  const activeDates = new Set(stats.filter(s => s.pages > 0).map(s => s.date));
  if (activeDates.size === 0) return 0;

  // Останній день активності
  const lastActiveDate = [...activeDates].sort().reverse()[0];
  const lastActive = new Date(lastActiveDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  lastActive.setHours(0, 0, 0, 0);

  // Якщо остання активність була більше ніж 1 день тому – серія перервана
  const diffDays = Math.floor((today - lastActive) / (1000 * 60 * 60 * 24));
  if (diffDays > 1) return 0;

  // Рахуємо серію від останньої активності назад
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
  const stats = (db.stats || []).filter((s) => s.userId === req.user.id);

  const totalPages = stats.reduce((sum, item) => sum + (item.pages || 0), 0);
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