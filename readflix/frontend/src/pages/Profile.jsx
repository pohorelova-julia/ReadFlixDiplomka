// frontend/src/pages/Profile.jsx
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../services/api";
import ProgressChart from "../components/ProgressChart";
import AchievementBadge from "../components/AchievementBadge";
import ReminderCard from "../components/ReminderCard";

function Profile() {
  const [stats, setStats] = useState([]);
  const [achievementData, setAchievementData] = useState({
    achievements: [],
    totalPages: 0,
    streak: 0,
    level: 1,
  });
  const [reminders, setReminders] = useState([]);
  const [reminderTime, setReminderTime] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loadingAuth, setLoadingAuth] = useState(true);

  // Локальна статистика книг
  const [bookCounts, setBookCounts] = useState({
    completed: 0,
    in_progress: 0,
    planned: 0,
  });

  // Загальна кількість прочитаних сторінок (розраховується з бібліотеки)
  const [totalPagesRead, setTotalPagesRead] = useState(0);
  const [completedPagesRead, setCompletedPagesRead] = useState(0);

  // Перевірка токена
  useEffect(() => {
    const token = localStorage.getItem("token");
    setIsAuthenticated(!!token);
    setLoadingAuth(false);
  }, []);

  // Завантаження даних
  useEffect(() => {
    if (isAuthenticated) {
      load();
    }
  }, [isAuthenticated]);

  // Функція для обчислення загальної кількості прочитаних сторінок
  const calculateTotalPagesRead = (library, progressMap) => {
    return library.reduce((total, book) => {
      const bookId = book.googleBooksId || book.id;
      const progress = progressMap[bookId];
      const pagesRead = progress?.pagesRead || 0;
      return total + pagesRead;
    }, 0);
  };

  // Функція для обчислення сторінок, прочитаних у завершених книгах
  const calculateCompletedPagesRead = (library, progressMap) => {
    return library.reduce((total, book) => {
      const status = book.status || "in_progress";
      if (status !== "completed") return total;
      const bookId = book.googleBooksId || book.id;
      const progress = progressMap[bookId];
      const pagesRead = progress?.pagesRead || 0;
      return total + pagesRead;
    }, 0);
  };

  async function load() {
    try {
      // Отримуємо бібліотеку та всі прогрес одночасно
      const library = await apiFetch("/library");

      // Отримуємо прогрес для кожної книги (можна паралельно)
      const progressMap = {};
      await Promise.all(
          library.map(async (book) => {
            const bookId = book.googleBooksId || book.id;
            try {
              const progress = await apiFetch(`/progress/${bookId}`);
              progressMap[bookId] = progress;
            } catch (err) {
              // Якщо прогресу немає – ігноруємо
              progressMap[bookId] = { pagesRead: 0, totalMinutes: 0 };
            }
          })
      );

      // Обчислюємо статистику
      const totalPages = calculateTotalPagesRead(library, progressMap);
      const completedPages = calculateCompletedPagesRead(library, progressMap);

      setTotalPagesRead(totalPages);
      setCompletedPagesRead(completedPages);

      // Підрахунок книг за статусами
      const counts = { completed: 0, in_progress: 0, planned: 0 };
      library.forEach((book) => {
        const status = book.status || "in_progress";
        counts[status]++;
      });
      setBookCounts(counts);

      // Інші дані (статистика, досягнення, нагадування)
      const [s, a, r] = await Promise.all([
        apiFetch("/stats"),
        apiFetch("/achievements"),
        apiFetch("/reminders"),
      ]);
      setStats(s);
      setAchievementData(a);
      setReminders(r);
    } catch (err) {
      console.error(err);
      if (err.status === 401) {
        localStorage.removeItem("token");
        setIsAuthenticated(false);
      }
    }
  }

  async function addReminder() {
    if (!reminderTime) return;
    try {
      await apiFetch("/reminders", {
        method: "POST",
        body: JSON.stringify({ time: reminderTime, label: "Щоденне читання" }),
      });
      setReminderTime("");
      load();
    } catch (err) {
      console.error(err);
    }
  }

  async function deleteReminder(id) {
    try {
      await apiFetch(`/reminders/${id}`, { method: "DELETE" });
      load();
    } catch (err) {
      console.error(err);
    }
  }

  if (loadingAuth) {
    return <div className="page">Завантаження...</div>;
  }

  if (!isAuthenticated) {
    return (
        <div className="page unauthenticated-message">
          <h2>Ви не зареєстровані</h2>
          <p>Щоб переглянути профіль та статистику, будь ласка, зареєструйтесь або увійдіть.</p>
          <div className="auth-buttons">
            <Link to="/register" className="btn btn-primary">Зареєструватися</Link>
            <Link to="/login" className="btn btn-outline">Увійти</Link>
          </div>
        </div>
    );
  }

  return (
      <div className="page">
        <h1>Профіль</h1>

        {/* Основна статистика (від бекенду) */}
        <div className="profile-stats">
          <div className="stat-box">
            <span>Прочитано сторінок (всього): </span>
            <strong>{totalPagesRead}</strong>
          </div>
          <div className="stat-box">
            <span>Рівень </span>
            <strong>{achievementData.level}</strong>
          </div>
          <div className="stat-box">
            <span>Серія днів </span>
            <strong>{achievementData.streak} дн.</strong>
          </div>
        </div>

        {/* Додаткова статистика по сторінках у завершених книгах */}
        <div className="profile-stats" style={{ marginBottom: "1rem" }}>
          <div className="stat-box">
            <span>Сторінок у прочитаних книгах: </span>
            <strong>{completedPagesRead}</strong>
          </div>
        </div>

        {/* Статистика кількості книг за статусами */}
        <div className="profile-stats" style={{ marginBottom: "2rem" }}>
          <div className="stat-box">
            <span>Прочитано книг </span>
            <strong>{bookCounts.completed}</strong>
          </div>
          <div className="stat-box">
            <span>В процесі </span>
            <strong>{bookCounts.in_progress}</strong>
          </div>
          <div className="stat-box">
            <span>В планах </span>
            <strong>{bookCounts.planned}</strong>
          </div>
        </div>

        <ProgressChart data={stats} />

        <section className="row-section">
          <h2>Досягнення</h2>
          <div className="achievements-grid">
            {achievementData.achievements.map((item) => (
                <AchievementBadge key={item.id} achievement={item} />
            ))}
          </div>
        </section>

        <section className="row-section">
          <h2>Нагадування</h2>
          <div className="reminder-form">
            <input
                type="time"
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
            />
            <button className="btn btn-primary" onClick={addReminder}>
              Додати нагадування
            </button>
          </div>
          <div className="reminders-grid">
            {reminders.map((reminder) => (
                <ReminderCard key={reminder.id} reminder={reminder} onDelete={deleteReminder} />
            ))}
          </div>
        </section>
      </div>
  );
}

export default Profile;