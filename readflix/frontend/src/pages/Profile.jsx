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

  // Приватність
  const [isProfilePublic, setIsProfilePublic] = useState(true);
  const [updatingPrivacy, setUpdatingPrivacy] = useState(false);

  // Аватар
  const [avatar, setAvatar] = useState(null);
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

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

  // Завантажити аватар з контексту або з API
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

  const getDaysSinceRegistration = (createdAt) => {
    if (!createdAt) return 0;
    const registrationDate = new Date(createdAt);
    const today = new Date();
    registrationDate.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);
    const diffTime = today - registrationDate;
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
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
      const pagesRead = progress?.pagesRead || 0;
      return total + pagesRead;
    }, 0);
  };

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
              const progress = await apiFetch(`/progress/${bookId}`);
              progressMap[bookId] = progress;
            } catch {
              progressMap[bookId] = { pagesRead: 0, totalMinutes: 0 };
            }
          })
      );

      const totalPages = calculateTotalPagesRead(library, progressMap);
      const completedPages = calculateCompletedPagesRead(library, progressMap);
      setTotalPagesRead(totalPages);
      setCompletedPagesRead(completedPages);

      const counts = { completed: 0, in_progress: 0, planned: 0 };
      library.forEach((book) => {
        const status = book.status || "in_progress";
        counts[status]++;
      });
      setBookCounts(counts);

      const [s, a, r] = await Promise.all([
        apiFetch("/stats"),
        apiFetch("/achievements"),
        apiFetch("/reminders"),
      ]);
      setStats(s);
      setAchievementData(a);
      setReminders(r);

      const streak = calculateStreak(s);
      setComputedStreak(streak);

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
      if (createdAt) {
        const days = getDaysSinceRegistration(createdAt);
        setDaysRegistered(days);
      }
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

  // Завантаження аватара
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
        headers: {}, // без Content-Type
      });
      setAvatar(res.avatar);
      // Оновити контекст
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

        {/* Аватар */}
        <div className="profile-avatar-section">
          <div className="avatar-container">
            {avatarPreview ? (
                <img src={avatarPreview} alt="Preview" className="profile-avatar" />
            ) : avatar ? (
                <img src={avatar} alt={user?.name} className="profile-avatar" />
            ) : (
                <div className="profile-avatar-placeholder">
                  {user?.name?.charAt(0).toUpperCase() || "?"}
                </div>
            )}
          </div>
          <div className="avatar-controls">
            <label className="btn btn-outline">
              Обрати файл
              <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarChange}
                  style={{ display: "none" }}
              />
            </label>
            {avatarFile && (
                <button className="btn btn-primary" onClick={uploadAvatar} disabled={uploadingAvatar}>
                  {uploadingAvatar ? "Завантаження..." : "Зберегти"}
                </button>
            )}
            {avatar && !avatarFile && (
                <button className="btn btn-outline" onClick={deleteAvatar}>
                  Видалити
                </button>
            )}
          </div>
        </div>

        {/* Налаштування приватності */}
        <div className="profile-settings" style={{ marginBottom: "1.5rem", background: "#1a1a1a", padding: "1rem", borderRadius: "8px" }}>
          <label style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer" }}>
            <input
                type="checkbox"
                checked={isProfilePublic}
                onChange={toggleProfilePublic}
                disabled={updatingPrivacy}
            />
            <span>Відкритий профіль (інші користувачі можуть бачити вашу статистику та досягнення)</span>
          </label>
        </div>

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
            <span>Серія днів (читання) </span>
            <strong>{computedStreak} дн.</strong>
          </div>
        </div>

        <div className="profile-stats" style={{ marginBottom: "1rem" }}>
          <div className="stat-box">
            <span>Днів з реєстрації: </span>
            <strong>{daysRegistered}</strong>
          </div>
          <div className="stat-box">
            <span>Сторінок у прочитаних книгах: </span>
            <strong>{completedPagesRead}</strong>
          </div>
        </div>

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