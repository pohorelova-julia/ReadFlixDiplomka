import { useEffect, useState } from "react";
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
    level: 1
  });
  const [reminders, setReminders] = useState([]);
  const [reminderTime, setReminderTime] = useState("");

  useEffect(() => {
    load();
  }, []);

  async function load() {
    const s = await apiFetch("/stats");
    const a = await apiFetch("/achievements");
    const r = await apiFetch("/reminders");

    setStats(s);
    setAchievementData(a);
    setReminders(r);
  }

  async function addReminder() {
    if (!reminderTime) return;

    await apiFetch("/reminders", {
      method: "POST",
      body: JSON.stringify({
        time: reminderTime,
        label: "Щоденне читання"
      })
    });

    setReminderTime("");
    load();
  }

  async function deleteReminder(id) {
    await apiFetch(`/reminders/${id}`, {
      method: "DELETE"
    });

    load();
  }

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
            <ReminderCard
              key={reminder.id}
              reminder={reminder}
              onDelete={deleteReminder}
            />
          ))}
        </div>
      </section>
    </div>
  );
}

export default Profile;