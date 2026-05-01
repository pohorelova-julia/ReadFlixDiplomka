import { useEffect, useState } from "react";
import { apiFetch } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";

function Admin() {
    const { isAdmin } = useAuth();
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState("users");
    const [users, setUsers] = useState([]);
    const [books, setBooks] = useState([]);
    const [comments, setComments] = useState([]);
    const [stats, setStats] = useState([]);
    const [reminders, setReminders] = useState([]);
    const [friends, setFriends] = useState([]);
    const [uploads, setUploads] = useState([]);
    const [summary, setSummary] = useState(null);
    const [achievements, setAchievements] = useState([]);
    const [editingAchievement, setEditingAchievement] = useState(null);
    const [editingBook, setEditingBook] = useState(null);
    const [loading, setLoading] = useState(true);
    const [blockForm, setBlockForm] = useState({ userId: null, type: 'forever', until: '' });
    const [warningModal, setWarningModal] = useState({ open: false, userId: null, commentId: null, reason: '' });

    useEffect(() => {
        if (!isAdmin) navigate("/");
    }, [isAdmin, navigate]);

    useEffect(() => {
        if (isAdmin) loadAllData();
    }, [isAdmin, activeTab]);

    async function loadAllData() {
        setLoading(true);
        try {
            const [usersRes, booksRes, commentsRes, statsRes, remindersRes, friendsRes, uploadsRes, summaryRes, achievementsRes] = await Promise.all([
                apiFetch("/admin/users"),
                apiFetch("/admin/books"),
                apiFetch("/admin/comments"),
                apiFetch("/admin/stats"),
                apiFetch("/admin/reminders"),
                apiFetch("/admin/friends"),
                apiFetch("/admin/uploads"),
                apiFetch("/admin/summary"),
                apiFetch("/admin/config/achievements")
            ]);
            setUsers(usersRes);
            setBooks(booksRes);
            setComments(commentsRes);
            setStats(statsRes);
            setReminders(remindersRes);
            setFriends(friendsRes);
            setUploads(uploadsRes);
            setSummary(summaryRes);
            setAchievements(achievementsRes);
        } catch (err) {
            console.error(err);
            alert("Помилка завантаження даних");
        } finally {
            setLoading(false);
        }
    }

    async function changeUserRole(userId, newRole) {
        try {
            await apiFetch(`/admin/users/${userId}/role`, { method: "PATCH", body: JSON.stringify({ role: newRole }) });
            setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: newRole } : u));
        } catch (err) { alert("Помилка зміни ролі"); }
    }

    async function blockUser(userId, blockedUntil) {
        try {
            await apiFetch(`/admin/users/${userId}/block`, { method: "PATCH", body: JSON.stringify({ blockedUntil }) });
            loadAllData();
            setBlockForm({ userId: null, type: 'forever', until: '' });
        } catch (err) { alert("Помилка блокування"); }
    }

    async function deleteUser(userId) {
        if (!window.confirm("Видалити користувача та всі його дані?")) return;
        try {
            await apiFetch(`/admin/users/${userId}`, { method: "DELETE" });
            setUsers(prev => prev.filter(u => u.id !== userId));
        } catch (err) { alert("Помилка видалення"); }
    }

    async function saveBook(bookData) {
        try {
            const updated = await apiFetch(`/admin/books/${bookData.id}`, { method: "PATCH", body: JSON.stringify(bookData) });
            setBooks(prev => prev.map(b => b.id === updated.id ? updated : b));
            setEditingBook(null);
        } catch (err) { alert("Помилка збереження"); }
    }

    async function deleteBook(bookId) {
        if (!window.confirm("Видалити книгу?")) return;
        try {
            await apiFetch(`/admin/books/${bookId}`, { method: "DELETE" });
            setBooks(prev => prev.filter(b => b.id !== bookId));
        } catch (err) { alert("Помилка видалення"); }
    }

    async function deleteComment(commentId) {
        if (!window.confirm("Видалити коментар?")) return;
        try {
            await apiFetch(`/admin/comments/${commentId}`, { method: "DELETE" });
            setComments(prev => prev.filter(c => c.id !== commentId));
        } catch (err) { alert("Помилка видалення"); }
    }

    async function issueWarning(userId, commentId, reason) {
        try {
            await apiFetch(`/admin/users/${userId}/warnings`, { method: "POST", body: JSON.stringify({ commentId, reason }) });
            loadAllData();
            setWarningModal({ open: false, userId: null, commentId: null, reason: '' });
        } catch (err) { alert("Помилка видачі попередження"); }
    }

    async function deleteStat(statId) {
        if (!window.confirm("Видалити статистичний запис?")) return;
        try {
            await apiFetch(`/admin/stats/${statId}`, { method: "DELETE" });
            setStats(prev => prev.filter(s => s.id !== statId));
        } catch (err) { alert("Помилка видалення"); }
    }

    async function deleteReminder(reminderId) {
        if (!window.confirm("Видалити нагадування?")) return;
        try {
            await apiFetch(`/admin/reminders/${reminderId}`, { method: "DELETE" });
            setReminders(prev => prev.filter(r => r.id !== reminderId));
        } catch (err) { alert("Помилка видалення"); }
    }

    async function deleteFriendship(friendshipId) {
        if (!window.confirm("Розірвати дружбу?")) return;
        try {
            await apiFetch(`/admin/friends/${friendshipId}`, { method: "DELETE" });
            setFriends(prev => prev.filter(f => f.id !== friendshipId));
        } catch (err) { alert("Помилка видалення"); }
    }

    async function deleteUpload(uploadId) {
        if (!window.confirm("Видалити файл?")) return;
        try {
            await apiFetch(`/admin/uploads/${uploadId}`, { method: "DELETE" });
            setUploads(prev => prev.filter(u => u.id !== uploadId));
        } catch (err) { alert("Помилка видалення"); }
    }

    async function saveAchievement(ach) {
        const method = ach.id ? "PUT" : "POST";
        const url = ach.id ? `/admin/config/achievements/${ach.id}` : "/admin/config/achievements";
        try {
            const saved = await apiFetch(url, { method, body: JSON.stringify(ach) });
            if (ach.id) {
                setAchievements(prev => prev.map(a => a.id === ach.id ? saved : a));
            } else {
                setAchievements(prev => [...prev, saved]);
            }
            setEditingAchievement(null);
        } catch (err) { alert("Помилка збереження"); }
    }

    async function deleteAchievement(id) {
        if (!window.confirm("Видалити досягнення?")) return;
        try {
            await apiFetch(`/admin/config/achievements/${id}`, { method: "DELETE" });
            setAchievements(prev => prev.filter(a => a.id !== id));
        } catch (err) { alert("Помилка видалення"); }
    }

    const tabs = [
        { key: "users", label: "👥 Користувачі" },
        { key: "books", label: "📚 Книги" },
        { key: "comments", label: "💬 Коментарі" },
        { key: "stats", label: "📊 Статистика" },
        { key: "reminders", label: "⏰ Нагадування" },
        { key: "friends", label: "🤝 Друзі" },
        { key: "uploads", label: "📁 Файли" },
        { key: "achievements", label: "🏆 Досягнення" }
    ];

    if (!isAdmin) return null;

    return (
        <div className="page admin-page">
            <h1 className="admin-title">Панель адміністратора</h1>

            {summary && (
                <div className="admin-stats-grid">
                    <div className="stat-card-admin">
                        <span className="stat-icon">👥</span>
                        <div>
                            <span className="stat-label">Користувачів</span>
                            <span className="stat-value">{summary.users}</span>
                        </div>
                    </div>
                    <div className="stat-card-admin">
                        <span className="stat-icon">📚</span>
                        <div>
                            <span className="stat-label">Книг</span>
                            <span className="stat-value">{summary.books}</span>
                        </div>
                    </div>
                    <div className="stat-card-admin">
                        <span className="stat-icon">💬</span>
                        <div>
                            <span className="stat-label">Коментарів</span>
                            <span className="stat-value">{summary.comments}</span>
                        </div>
                    </div>
                    <div className="stat-card-admin">
                        <span className="stat-icon">📖</span>
                        <div>
                            <span className="stat-label">Прочитано сторінок</span>
                            <span className="stat-value">{summary.pagesRead}</span>
                        </div>
                    </div>
                    <div className="stat-card-admin">
                        <span className="stat-icon">👑</span>
                        <div>
                            <span className="stat-label">Адмінів</span>
                            <span className="stat-value">{summary.admins}</span>
                        </div>
                    </div>
                    <div className="stat-card-admin">
                        <span className="stat-icon">⏰</span>
                        <div>
                            <span className="stat-label">Нагадувань</span>
                            <span className="stat-value">{summary.reminders}</span>
                        </div>
                    </div>
                    <div className="stat-card-admin">
                        <span className="stat-icon">🤝</span>
                        <div>
                            <span className="stat-label">Дружб</span>
                            <span className="stat-value">{summary.friendships}</span>
                        </div>
                    </div>
                </div>
            )}

            <div className="admin-tabs">
                {tabs.map(tab => (
                    <button
                        key={tab.key}
                        className={`admin-tab ${activeTab === tab.key ? "active" : ""}`}
                        onClick={() => setActiveTab(tab.key)}
                    >
                        {tab.label}
                    </button>
                ))}
                <button className="admin-tab refresh-btn" onClick={loadAllData}>🔄 Оновити</button>
            </div>

            <div className="admin-content">
                {loading ? (
                    <div className="loading-container"><div className="loader"></div></div>
                ) : (
                    <>
                        {activeTab === "users" && (
                            <section>
                                <h2>Користувачі ({users.length})</h2>
                                <div className="admin-table-wrapper">
                                    <table className="admin-table">
                                        <thead>
                                        <tr>
                                            <th>Ім'я</th>
                                            <th>Email</th>
                                            <th>Роль</th>
                                            <th>Дата</th>
                                            <th>Статус</th>
                                            <th>⚠️</th>
                                            <th>Дії</th>
                                        </tr>
                                        </thead>
                                        <tbody>
                                        {users.map(u => {
                                            const isBlocked = u.blockedUntil && new Date(u.blockedUntil) > new Date();
                                            return (
                                                <tr key={u.id}>
                                                    <td>{u.name}</td>
                                                    <td>{u.email}</td>
                                                    <td>
                                                        <select
                                                            value={u.role || "user"}
                                                            onChange={(e) => changeUserRole(u.id, e.target.value)}
                                                            className="role-select"
                                                        >
                                                            <option value="user">Користувач</option>
                                                            <option value="admin">Адмін</option>
                                                        </select>
                                                    </td>
                                                    <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                                                    <td>
                                                        {isBlocked ? (
                                                            <span className="badge badge-blocked">🔒 Заблоковано</span>
                                                        ) : (
                                                            <span className="badge badge-active">✅ Активний</span>
                                                        )}
                                                    </td>
                                                    <td>{u.warningsCount || 0}</td>
                                                    <td className="actions-cell">
                                                        <button className="btn-icon-admin danger" onClick={() => deleteUser(u.id)} title="Видалити">🗑️</button>
                                                        {blockForm.userId === u.id ? (
                                                            <div className="block-inline">
                                                                <select value={blockForm.type} onChange={e => setBlockForm({...blockForm, type: e.target.value})}>
                                                                    <option value="forever">Назавжди</option>
                                                                    <option value="until">До</option>
                                                                </select>
                                                                {blockForm.type === 'until' && (
                                                                    <input type="datetime-local" value={blockForm.until} onChange={e => setBlockForm({...blockForm, until: e.target.value})} />
                                                                )}
                                                                <button className="btn-icon-admin" onClick={() => {
                                                                    const until = blockForm.type === 'forever' ? '2999-12-31T23:59:59' : blockForm.until;
                                                                    blockUser(u.id, until);
                                                                }}>✓</button>
                                                                <button className="btn-icon-admin" onClick={() => setBlockForm({ userId: null, type: 'forever', until: '' })}>✖</button>
                                                            </div>
                                                        ) : (
                                                            <button className="btn-icon-admin warning" onClick={() => setBlockForm({ userId: u.id, type: 'forever', until: '' })} title="Заблокувати">
                                                                {isBlocked ? '🔓' : '🔒'}
                                                            </button>
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                        </tbody>
                                    </table>
                                </div>
                            </section>
                        )}

                        {activeTab === "books" && (
                            <section>
                                <h2>Книги ({books.length})</h2>
                                <div className="admin-table-wrapper">
                                    <table className="admin-table">
                                        <thead>
                                        <tr>
                                            <th>Назва</th>
                                            <th>Автор</th>
                                            <th>Власник</th>
                                            <th>Статус</th>
                                            <th>Стор.</th>
                                            <th>Дії</th>
                                        </tr>
                                        </thead>
                                        <tbody>
                                        {books.map(b => (
                                            <tr key={b.id}>
                                                <td>{b.title}</td>
                                                <td>{b.author}</td>
                                                <td>{b.ownerName}</td>
                                                <td>{b.status || "in_progress"}</td>
                                                <td>{b.pages || 0}</td>
                                                <td className="actions-cell">
                                                    <button className="btn-icon-admin" onClick={() => setEditingBook(b)}>✏️</button>
                                                    <button className="btn-icon-admin danger" onClick={() => deleteBook(b.id)}>🗑️</button>
                                                </td>
                                            </tr>
                                        ))}
                                        </tbody>
                                    </table>
                                </div>
                                {editingBook && (
                                    <div className="modal-overlay" onClick={() => setEditingBook(null)}>
                                        <div className="modal-content" onClick={e => e.stopPropagation()}>
                                            <h3>Редагувати книгу</h3>
                                            <label>Назва: <input value={editingBook.title || ""} onChange={e => setEditingBook({...editingBook, title: e.target.value})} /></label>
                                            <label>Автор: <input value={editingBook.author || ""} onChange={e => setEditingBook({...editingBook, author: e.target.value})} /></label>
                                            <label>Сторінок: <input type="number" value={editingBook.pages || 0} onChange={e => setEditingBook({...editingBook, pages: parseInt(e.target.value) || 0})} /></label>
                                            <label>Статус: <select value={editingBook.status || "in_progress"} onChange={e => setEditingBook({...editingBook, status: e.target.value})}>
                                                <option value="in_progress">В процесі</option>
                                                <option value="completed">Прочитано</option>
                                                <option value="planned">В планах</option>
                                            </select></label>
                                            <label>Обкладинка: <input value={editingBook.cover || ""} onChange={e => setEditingBook({...editingBook, cover: e.target.value})} /></label>
                                            <div className="modal-buttons">
                                                <button className="btn btn-primary" onClick={() => saveBook(editingBook)}>Зберегти</button>
                                                <button className="btn btn-outline" onClick={() => setEditingBook(null)}>Скасувати</button>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </section>
                        )}

                        {activeTab === "comments" && (
                            <section>
                                <h2>Коментарі ({comments.length})</h2>
                                <div className="admin-list">
                                    {comments.map(c => (
                                        <div key={c.id} className="comment-item">
                                            <div><strong>{c.userName}</strong> ({c.userEmail})</div>
                                            <div className="comment-text">{c.text}</div>
                                            <div className="comment-meta">{new Date(c.createdAt).toLocaleString()}</div>
                                            <div className="actions-cell">
                                                <button className="btn-icon-admin danger" onClick={() => deleteComment(c.id)}>🗑️</button>
                                                <button className="btn-icon-admin warning" onClick={() => setWarningModal({ open: true, userId: c.userId, commentId: c.id, reason: '' })}>⚠️</button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </section>
                        )}

                        {activeTab === "stats" && (
                            <section>
                                <h2>Статистика ({stats.length})</h2>
                                <div className="admin-table-wrapper">
                                    <table className="admin-table">
                                        <thead><tr><th>Користувач</th><th>Дата</th><th>Сторінок</th><th>Дії</th></tr></thead>
                                        <tbody>
                                        {stats.map(s => (
                                            <tr key={s.id}>
                                                <td>{s.userName}</td>
                                                <td>{s.date}</td>
                                                <td>{s.pages}</td>
                                                <td><button className="btn-icon-admin danger" onClick={() => deleteStat(s.id)}>🗑️</button></td>
                                            </tr>
                                        ))}
                                        </tbody>
                                    </table>
                                </div>
                            </section>
                        )}

                        {activeTab === "reminders" && (
                            <section>
                                <h2>Нагадування ({reminders.length})</h2>
                                <div className="admin-table-wrapper">
                                    <table className="admin-table">
                                        <thead><tr><th>Користувач</th><th>Час</th><th>Мітка</th><th>Дії</th></tr></thead>
                                        <tbody>
                                        {reminders.map(r => (
                                            <tr key={r.id}>
                                                <td>{r.userName}</td>
                                                <td>{r.time}</td>
                                                <td>{r.label}</td>
                                                <td><button className="btn-icon-admin danger" onClick={() => deleteReminder(r.id)}>🗑️</button></td>
                                            </tr>
                                        ))}
                                        </tbody>
                                    </table>
                                </div>
                            </section>
                        )}

                        {activeTab === "friends" && (
                            <section>
                                <h2>Дружби ({friends.length})</h2>
                                <div className="admin-table-wrapper">
                                    <table className="admin-table">
                                        <thead><tr><th>Користувач 1</th><th>Користувач 2</th><th>Дата</th><th>Дії</th></tr></thead>
                                        <tbody>
                                        {friends.map(f => (
                                            <tr key={f.id}>
                                                <td>{f.user1Name}</td>
                                                <td>{f.user2Name}</td>
                                                <td>{new Date(f.createdAt).toLocaleString()}</td>
                                                <td><button className="btn-icon-admin danger" onClick={() => deleteFriendship(f.id)}>🗑️</button></td>
                                            </tr>
                                        ))}
                                        </tbody>
                                    </table>
                                </div>
                            </section>
                        )}

                        {activeTab === "uploads" && (
                            <section>
                                <h2>Файли ({uploads.length})</h2>
                                <div className="admin-table-wrapper">
                                    <table className="admin-table">
                                        <thead><tr><th>Користувач</th><th>Файл</th><th>MIME</th><th>Шлях</th><th>Дії</th></tr></thead>
                                        <tbody>
                                        {uploads.map(u => (
                                            <tr key={u.id}>
                                                <td>{u.userName}</td>
                                                <td>{u.originalname}</td>
                                                <td>{u.mimetype}</td>
                                                <td>{u.path}</td>
                                                <td><button className="btn-icon-admin danger" onClick={() => deleteUpload(u.id)}>🗑️</button></td>
                                            </tr>
                                        ))}
                                        </tbody>
                                    </table>
                                </div>
                            </section>
                        )}

                        {activeTab === "achievements" && (
                            <section>
                                <h2>Досягнення</h2>
                                <button className="btn btn-primary" style={{ marginBottom: 20 }} onClick={() => setEditingAchievement({ title: "", description: "", type: "pages", threshold: 0, icon: "🏆" })}>+ Додати</button>
                                <div className="admin-table-wrapper">
                                    <table className="admin-table">
                                        <thead><tr><th>Назва</th><th>Опис</th><th>Тип</th><th>Поріг</th><th>Іконка</th><th>Дії</th></tr></thead>
                                        <tbody>
                                        {achievements.map(ach => (
                                            <tr key={ach.id}>
                                                <td>{ach.title}</td>
                                                <td>{ach.description}</td>
                                                <td>{ach.type === "pages" ? "Сторінки" : "Серія"}</td>
                                                <td>{ach.threshold}</td>
                                                <td>{ach.icon}</td>
                                                <td className="actions-cell">
                                                    <button className="btn-icon-admin" onClick={() => setEditingAchievement(ach)}>✏️</button>
                                                    <button className="btn-icon-admin danger" onClick={() => deleteAchievement(ach.id)}>🗑️</button>
                                                </td>
                                            </tr>
                                        ))}
                                        </tbody>
                                    </table>
                                </div>
                                {editingAchievement && (
                                    <div className="modal-overlay" onClick={() => setEditingAchievement(null)}>
                                        <div className="modal-content" onClick={e => e.stopPropagation()}>
                                            <h3>{editingAchievement.id ? "Редагувати" : "Нове"} досягнення</h3>
                                            <label>Назва: <input value={editingAchievement.title || ""} onChange={e => setEditingAchievement({...editingAchievement, title: e.target.value})} /></label>
                                            <label>Опис: <input value={editingAchievement.description || ""} onChange={e => setEditingAchievement({...editingAchievement, description: e.target.value})} /></label>
                                            <label>Тип: <select value={editingAchievement.type || "pages"} onChange={e => setEditingAchievement({...editingAchievement, type: e.target.value})}>
                                                <option value="pages">Сторінки</option>
                                                <option value="streak">Серія</option>
                                            </select></label>
                                            <label>Поріг: <input type="number" value={editingAchievement.threshold || 0} onChange={e => setEditingAchievement({...editingAchievement, threshold: parseInt(e.target.value)})} /></label>
                                            <label>Іконка: <input value={editingAchievement.icon || ""} onChange={e => setEditingAchievement({...editingAchievement, icon: e.target.value})} /></label>
                                            <div className="modal-buttons">
                                                <button className="btn btn-primary" onClick={() => saveAchievement(editingAchievement)}>Зберегти</button>
                                                <button className="btn btn-outline" onClick={() => setEditingAchievement(null)}>Скасувати</button>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </section>
                        )}
                    </>
                )}
            </div>

            {warningModal.open && (
                <div className="modal-overlay" onClick={() => setWarningModal({ open: false })}>
                    <div className="modal-content" onClick={e => e.stopPropagation()}>
                        <h3>Видати попередження</h3>
                        <label>Причина:
                            <input value={warningModal.reason} onChange={e => setWarningModal({...warningModal, reason: e.target.value})} placeholder="Причина попередження" />
                        </label>
                        <div className="modal-buttons">
                            <button className="btn btn-primary" onClick={() => issueWarning(warningModal.userId, warningModal.commentId, warningModal.reason)}>Видати</button>
                            <button className="btn btn-outline" onClick={() => setWarningModal({ open: false })}>Скасувати</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Admin;