const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const path = require("path");

dotenv.config({ path: path.resolve(__dirname, ".env") });

// Passport — імпортуємо одразу, щоб потім додати middleware
const passport = require('./config/passport');

const authRoutes = require("./routes/auth");
const bookRoutes = require("./routes/books");
const notesRoutes = require("./routes/notes");
const progressRoutes = require("./routes/progress");
const statsRoutes = require("./routes/stats");
const libraryRoutes = require("./routes/library");
const achievementsRoutes = require("./routes/achievements");
const remindersRoutes = require("./routes/reminders");
const uploadsRoutes = require("./routes/uploads");
const recommendationsRoutes = require("./routes/recommendations");
const commentsRoutes = require("./routes/comments");
const usersRoutes = require("./routes/users");
const friendsRoutes = require("./routes/friends");
const avatarRoutes = require("./routes/avatar");
const adminRoutes = require("./routes/admin");
const { startReminderScheduler } = require('./scheduler');

const app = express();

// Загальні middleware
app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use("/uploads", express.static(path.join(__dirname, "../frontend/public/uploads")));

// Passport middleware — ОБОВ'ЯЗКОВО до маршрутів !!!
app.use(passport.initialize());

// Головний маршрут
app.get("/", (req, res) => {
  res.json({ message: "ReadFlix API working" });
});

// Маршрути API
app.use("/api/auth", authRoutes);
app.use("/api/books", bookRoutes);
app.use("/api/notes", notesRoutes);
app.use("/api/progress", progressRoutes);
app.use("/api/stats", statsRoutes);
app.use("/api/library", libraryRoutes);
app.use("/api/achievements", achievementsRoutes);
app.use("/api/reminders", remindersRoutes);
app.use("/api/uploads", uploadsRoutes);
app.use("/api/recommendations", recommendationsRoutes);
app.use("/api/comments", commentsRoutes);
app.use("/api/users", usersRoutes);
app.use("/api/friends", friendsRoutes);
app.use("/api/avatar", avatarRoutes);
app.use("/api/admin", adminRoutes);

// Запуск сервера
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
  startReminderScheduler();
  console.log('Reminder scheduler started');
});