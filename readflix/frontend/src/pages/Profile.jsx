// src/pages/Profile.jsx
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

  // Перевірка токена при монтуванні
  useEffect(() => {
    const token = localStorage.getItem("token");
    setIsAuthenticated(!!token);
    setLoadingAuth(false);
  }, []);

  // Завантажуємо дані тільки якщо користувач автентифікований
  useEffect(() => {
    if (isAuthenticated) {
      load();
    }
  }, [isAuthenticated]);

  async function load() {
    try {
      const s = await apiFetch("/stats");
      const a = await apiFetch("/achievements");
      const r = await apiFetch("/reminders");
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
            <Link to="/register" className="btn btn-primary">
              Зареєструватися
            </Link>
            <Link to="/login" className="btn btn-outline">
              Увійти
            </Link>
          </div>
        </div>
    );
  }

  // Основний вміст для автентифікованих користувачів
  return (
      <div className="page">
        <h1>Профіль</h1>

        <div className="profile-stats">
          <div className="stat-box">
            <span>Прочитано сторінок</span>
            <strong>{achievementData.totalPages}</strong>
          </div>
          <div className="stat-box">
            <span>Рівень</span>
            <strong>{achievementData.level}</strong>
          </div>
          <div className="stat-box">
            <span>Streak</span>
            <strong>{achievementData.streak} дн.</strong>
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