// frontend/src/pages/Profile.jsx
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../services/api";
import { useAuth } from "../context/AuthContext";
import ProgressChart from "../components/ProgressChart";
import AchievementBadge from "../components/AchievementBadge";
import ReminderCard from "../components/ReminderCard";

function Profile() {
  const { user, login } = useAuth();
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
  const [bookCounts, setBookCounts] = useState({
    completed: 0,
    in_progress: 0,
    planned: 0,
  });
  const [totalPagesRead, setTotalPagesRead] = useState(0);
  const [completedPagesRead, setCompletedPagesRead] = useState(0);
  const [daysRegistered, setDaysRegistered] = useState(0);
  const [computedStreak, setComputedStreak] = useState(0);
  const [isProfilePublic, setIsProfilePublic] = useState(true);
  const [updatingPrivacy, setUpdatingPrivacy] = useState(false);
  const [avatar, setAvatar] = useState(null);
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [warnings, setWarnings] = useState([]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    setIsAuthenticated(!!token);
    setLoadingAuth(false);
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      load();
      loadPrivacySettings();
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (user?.avatar) {
      setAvatar(user.avatar);
    } else if (isAuthenticated) {
      apiFetch("/auth/me")
          .then(data => {
            if (data.avatar) setAvatar(data.avatar);
          })
          .catch(console.error);
    }
  }, [user, isAuthenticated]);

  // Автоскрол до попереджень при переході за #warnings
  useEffect(() => {
    if (window.location.hash === "#warnings") {
      const el = document.getElementById("warnings");
      if (el) {
        setTimeout(() => el.scrollIntoView({ behavior: "smooth" }), 200);
      }
    }
  }, []);

  const getDaysSinceRegistration = (createdAt) => {
    if (!createdAt) return 0;
    const registrationDate = new Date(createdAt);
    const today = new Date();
    registrationDate.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);
    const diffTime = today - registrationDate;
    return Math.floor(diffTime / (1000 * 60 * 60 * 24));
  };

  const calculateStreak = (stats) => {
    if (!stats || stats.length === 0) return 0;
    const activeDates = new Set();
    stats.forEach(stat => {
      if (stat.pages > 0) activeDates.add(stat.date);
    });
    if (activeDates.size === 0) return 0;

    let streak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayStr = today.toISOString().split('T')[0];
    let currentDate = new Date(today);
    if (!activeDates.has(todayStr)) {
      currentDate.setDate(currentDate.getDate() - 1);
    }
    while (true) {
      const dateStr = currentDate.toISOString().split('T')[0];
      if (activeDates.has(dateStr)) {
        streak++;
        currentDate.setDate(currentDate.getDate() - 1);
      } else {
        break;
      }
    }
    return streak;
  };

  const calculateTotalPagesRead = (library, progressMap) => {
    return library.reduce((total, book) => {
      const bookId = book.googleBooksId || book.id;
      const progress = progressMap[bookId];
      return total + (progress?.pagesRead || 0);
    }, 0);
  };

  const calculateCompletedPagesRead = (library, progressMap) => {
    return library.reduce((total, book) => {
      if ((book.status || "in_progress") !== "completed") return total;
      const bookId = book.googleBooksId || book.id;
      const progress = progressMap[bookId];
      return total + (progress?.pagesRead || 0);
    }, 0);
  };

  async function loadPrivacySettings() {
    try {
      const data = await apiFetch("/auth/me");
      setIsProfilePublic(data.isProfilePublic !== false);
      if (data.avatar) setAvatar(data.avatar);
    } catch (err) {
      console.error("Не вдалося завантажити налаштування приватності", err);
    }
  }

  async function toggleProfilePublic() {
    const newValue = !isProfilePublic;
    setUpdatingPrivacy(true);
    try {
      await apiFetch("/users/profile/settings", {
        method: "PATCH",
        body: JSON.stringify({ isProfilePublic: newValue }),
      });
      setIsProfilePublic(newValue);
      const currentUser = JSON.parse(localStorage.getItem("user") || "{}");
      currentUser.isProfilePublic = newValue;
      localStorage.setItem("user", JSON.stringify(currentUser));
    } catch (err) {
      console.error(err);
      alert("Не вдалося оновити налаштування приватності");
    } finally {
      setUpdatingPrivacy(false);
    }
  }

  async function load() {
    try {
      const library = await apiFetch("/library");
      const progressMap = {};
      await Promise.all(
          library.map(async (book) => {
            const bookId = book.googleBooksId || book.id;
            try {
              progressMap[bookId] = await apiFetch(`/progress/${bookId}`);
            } catch {
              progressMap[bookId] = { pagesRead: 0, totalMinutes: 0 };
            }
          })
      );

      setTotalPagesRead(calculateTotalPagesRead(library, progressMap));
      setCompletedPagesRead(calculateCompletedPagesRead(library, progressMap));

      const counts = { completed: 0, in_progress: 0, planned: 0 };
      library.forEach((book) => {
        const status = book.status || "in_progress";
        counts[status]++;
      });
      setBookCounts(counts);

      const [s, a, r, w] = await Promise.all([
        apiFetch("/stats"),
        apiFetch("/achievements"),
        apiFetch("/reminders"),
        apiFetch("/users/me/warnings")
      ]);
      setStats(s);
      setAchievementData(a);
      setReminders(r);
      setWarnings(w);
      setComputedStreak(calculateStreak(s));

      let createdAt = user?.createdAt;
      if (!createdAt) {
        try {
          const profile = await apiFetch("/auth/me");
          createdAt = profile.createdAt;
          if (login && profile) {
            const currentUser = JSON.parse(localStorage.getItem("user") || "{}");
            const updatedUser = { ...currentUser, createdAt: profile.createdAt };
            localStorage.setItem("user", JSON.stringify(updatedUser));
            login({ token: localStorage.getItem("token"), user: updatedUser });
          }
        } catch (err) {
          console.warn("Не вдалося отримати дату реєстрації", err);
        }
      }
      if (createdAt) setDaysRegistered(getDaysSinceRegistration(createdAt));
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

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const uploadAvatar = async () => {
    if (!avatarFile) return;
    setUploadingAvatar(true);
    const formData = new FormData();
    formData.append("avatar", avatarFile);
    try {
      const res = await apiFetch("/avatar", {
        method: "POST",
        body: formData,
        headers: {},
      });
      setAvatar(res.avatar);
      if (user) {
        const updatedUser = { ...user, avatar: res.avatar };
        localStorage.setItem("user", JSON.stringify(updatedUser));
        login({ token: localStorage.getItem("token"), user: updatedUser });
      }
      setAvatarFile(null);
      setAvatarPreview(null);
    } catch (err) {
      console.error(err);
      alert("Помилка завантаження аватара");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const deleteAvatar = async () => {
    if (!window.confirm("Видалити аватар?")) return;
    try {
      await apiFetch("/avatar", { method: "DELETE" });
      setAvatar(null);
      if (user) {
        const updatedUser = { ...user, avatar: null };
        localStorage.setItem("user", JSON.stringify(updatedUser));
        login({ token: localStorage.getItem("token"), user: updatedUser });
      }
    } catch (err) {
      console.error(err);
      alert("Помилка видалення аватара");
    }
  };

  if (loadingAuth) return <div className="page">Завантаження...</div>;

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
      <div className="profile-page">
        <div className="profile-header">
          <div className="profile-avatar-wrapper">
            <div className="profile-avatar-large">
              {avatarPreview ? (
                  <img src={avatarPreview} alt="Preview" />
              ) : avatar ? (
                  <img src={avatar} alt={user?.name} />
              ) : (
                  <span className="avatar-placeholder">{user?.name?.charAt(0).toUpperCase() || "?"}</span>
              )}
            </div>
            <div className="avatar-actions">
              <label className="btn btn-outline btn-sm">
                Змінити
                <input type="file" accept="image/*" onChange={handleAvatarChange} style={{ display: "none" }} />
              </label>
              {avatarFile && (
                  <button className="btn btn-primary btn-sm" onClick={uploadAvatar} disabled={uploadingAvatar}>
                    {uploadingAvatar ? "..." : "Зберегти"}
                  </button>
              )}
              {avatar && !avatarFile && (
                  <button className="btn btn-outline btn-sm" onClick={deleteAvatar}>Видалити</button>
              )}
            </div>
          </div>

          <div className="profile-info">
            <h1 className="profile-name">{user?.name}</h1>
            <p className="profile-email">{user?.email}</p>
            <p className="profile-joined">
              На ReadFlix з {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : "—"}
            </p>
          </div>

          <div className="profile-highlight-stats">
            <div className="highlight-stat">
              <span className="stat-label">Прочитано сторінок</span>
              <span className="stat-number">{totalPagesRead}</span>
            </div>
            <div className="highlight-stat">
              <span className="stat-label">Рівень</span>
              <span className="stat-number">{achievementData.level}</span>
            </div>
            <div className="highlight-stat">
              <span className="stat-label">Серія днів</span>
              <span className="stat-number">{computedStreak}</span>
            </div>
          </div>
        </div>

        <div className="profile-grid">
          <div className="profile-left">
            <section className="profile-card">
              <h3>Прогрес читання</h3>
              <ProgressChart data={stats} />
            </section>

            <section className="profile-card">
              <h3>Досягнення</h3>
              <div className="achievements-grid">
                {achievementData.achievements.map((item) => (
                    <AchievementBadge key={item.id} achievement={item} />
                ))}
              </div>
            </section>
          </div>

          <div className="profile-right">
            <section className="profile-card stats-card">
              <h3>Статистика бібліотеки</h3>
              <div className="stats-grid-vertical">
                <div className="stat-row">
                  <span>Прочитано книг</span>
                  <strong>{bookCounts.completed}</strong>
                </div>
                <div className="stat-row">
                  <span>В процесі</span>
                  <strong>{bookCounts.in_progress}</strong>
                </div>
                <div className="stat-row">
                  <span>В планах</span>
                  <strong>{bookCounts.planned}</strong>
                </div>
                <div className="stat-row">
                  <span>Сторінок у прочитаних</span>
                  <strong>{completedPagesRead}</strong>
                </div>
                <div className="stat-row">
                  <span>Днів з реєстрації</span>
                  <strong>{daysRegistered}</strong>
                </div>
              </div>
            </section>

            <section className="profile-card warnings-card" id="warnings">
              <h3>⚠️ Попередження</h3>
              {warnings.length === 0 ? (
                  <p className="muted">У вас немає попереджень</p>
              ) : (
                  <div className="warnings-list">
                    {warnings.map(w => (
                        <div key={w.id} className="warning-item">
                          <div className="warning-reason">{w.reason}</div>
                          <div className="warning-date">{new Date(w.createdAt).toLocaleString()}</div>
                          {w.commentId && <div className="warning-comment">Коментар ID: {w.commentId}</div>}
                        </div>
                    ))}
                  </div>
              )}
            </section>

            <section className="profile-card settings-card">
              <h3>Налаштування</h3>
              <label className="privacy-toggle">
                <input
                    type="checkbox"
                    checked={isProfilePublic}
                    onChange={toggleProfilePublic}
                    disabled={updatingPrivacy}
                />
                <span>Відкритий профіль (інші бачать статистику та досягнення)</span>
              </label>
            </section>

            <section className="profile-card reminders-card">
              <h3>Нагадування</h3>
              <div className="reminder-form">
                <input
                    type="time"
                    value={reminderTime}
                    onChange={(e) => setReminderTime(e.target.value)}
                    className="time-input"
                />
                <button className="btn btn-primary btn-sm" onClick={addReminder}>
                  Додати
                </button>
              </div>
              <div className="reminders-list">
                {reminders.length === 0 ? (
                    <p className="muted">Немає нагадувань</p>
                ) : (
                    reminders.map((reminder) => (
                        <ReminderCard key={reminder.id} reminder={reminder} onDelete={deleteReminder} />
                    ))
                )}
              </div>
            </section>
          </div>
        </div>
      </div>
  );
}

export default Profile;