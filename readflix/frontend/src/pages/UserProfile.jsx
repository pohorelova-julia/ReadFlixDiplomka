// frontend/src/pages/UserProfile.jsx
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { apiFetch } from "../services/api";
import AchievementBadge from "../components/AchievementBadge";

function UserProfile() {
    const { userId } = useParams();
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        async function fetchProfile() {
            try {
                const data = await apiFetch(`/users/${userId}/profile`);
                setProfile(data);
            } catch (err) {
                console.error(err);
                if (err.status === 403) {
                    setError("Профіль користувача закритий");
                } else if (err.status === 404) {
                    setError("Користувача не знайдено");
                } else {
                    setError("Не вдалося завантажити профіль користувача");
                }
            } finally {
                setLoading(false);
            }
        }
        fetchProfile();
    }, [userId]);

    if (loading) return <div className="page">Завантаження...</div>;
    if (error) return <div className="page error-message">{error}</div>;
    if (!profile) return <div className="page">Користувача не знайдено</div>;

    const daysRegistered = profile.createdAt
        ? Math.floor((new Date() - new Date(profile.createdAt)) / (1000 * 60 * 60 * 24))
        : 0;

    return (
        <div className="page">
            <div className="user-profile-header" style={{ textAlign: "center" }}>
                <div className="profile-avatar-section" style={{ justifyContent: "center" }}>
                    <div className="avatar-container" style={{ width: "120px", height: "120px" }}>
                        {profile.avatar ? (
                            <img src={profile.avatar} alt={profile.name} className="profile-avatar" />
                        ) : (
                            <div className="profile-avatar-placeholder">
                                {profile.name?.charAt(0).toUpperCase() || '?'}
                            </div>
                        )}
                    </div>
                </div>
                <h1>{profile.name}</h1>
                <p className="muted">На ReadFlix з {new Date(profile.createdAt).toLocaleDateString()}</p>
            </div>

            <div className="profile-stats">
                <div className="stat-box">
                    <span>Прочитано сторінок</span>
                    <strong>{profile.totalPages}</strong>
                </div>
                <div className="stat-box">
                    <span>Рівень</span>
                    <strong>{profile.level}</strong>
                </div>
                <div className="stat-box">
                    <span>Серія днів</span>
                    <strong>{profile.streak} дн.</strong>
                </div>
            </div>

            <div className="profile-stats">
                <div className="stat-box">
                    <span>Днів з реєстрації</span>
                    <strong>{daysRegistered}</strong>
                </div>
                <div className="stat-box">
                    <span>Сторінок у прочитаних книгах</span>
                    <strong>{profile.completedPagesRead || 0}</strong>
                </div>
            </div>

            <div className="profile-stats">
                <div className="stat-box">
                    <span>Прочитано книг</span>
                    <strong>{profile.bookCounts.completed}</strong>
                </div>
                <div className="stat-box">
                    <span>В процесі</span>
                    <strong>{profile.bookCounts.in_progress}</strong>
                </div>
                <div className="stat-box">
                    <span>В планах</span>
                    <strong>{profile.bookCounts.planned}</strong>
                </div>
            </div>

            <section className="row-section">
                <h2>Досягнення</h2>
                <div className="achievements-grid">
                    {profile.achievements.map((item) => (
                        <AchievementBadge key={item.id} achievement={item} />
                    ))}
                </div>
            </section>

            <div className="back-link">
                <Link to="/" className="btn btn-outline">← На головну</Link>
            </div>
        </div>
    );
}

export default UserProfile;