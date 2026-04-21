// frontend/src/pages/Admin.jsx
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
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);

    // Захист: якщо не адмін, редирект на головну
    useEffect(() => {
        if (!isAdmin) {
            navigate("/");
        }
    }, [isAdmin, navigate]);

    useEffect(() => {
        if (isAdmin) {
            loadAllData();
        }
    }, [isAdmin, activeTab]);

    async function loadAllData() {
        setLoading(true);
        try {
            const [usersRes, booksRes, commentsRes, statsRes] = await Promise.all([
                apiFetch("/admin/users"),
                apiFetch("/admin/books"),
                apiFetch("/admin/comments"),
                apiFetch("/admin/stats"),
            ]);
            setUsers(usersRes);
            setBooks(booksRes);
            setComments(commentsRes);
            setStats(statsRes);
        } catch (err) {
            console.error(err);
            alert("Помилка завантаження даних адмінки");
        } finally {
            setLoading(false);
        }
    }

    async function changeUserRole(userId, newRole) {
        try {
            await apiFetch(`/admin/users/${userId}/role`, {
                method: "PATCH",
                body: JSON.stringify({ role: newRole }),
            });
            setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: newRole } : u));
            loadAllData(); // оновити статистику
        } catch (err) {
            alert("Помилка зміни ролі");
        }
    }

    async function deleteUser(userId) {
        if (!window.confirm("Ви впевнені? Це видалить користувача та всі його дані!")) return;
        try {
            await apiFetch(`/admin/users/${userId}`, { method: "DELETE" });
            setUsers(prev => prev.filter(u => u.id !== userId));
            loadAllData();
        } catch (err) {
            alert("Помилка видалення");
        }
    }

    async function deleteBook(bookId) {
        if (!window.confirm("Видалити книгу з бібліотеки?")) return;
        try {
            await apiFetch(`/admin/books/${bookId}`, { method: "DELETE" });
            setBooks(prev => prev.filter(b => b.id !== bookId));
            loadAllData();
        } catch (err) {
            alert("Помилка видалення книги");
        }
    }

    async function deleteComment(commentId) {
        if (!window.confirm("Видалити коментар?")) return;
        try {
            await apiFetch(`/admin/comments/${commentId}`, { method: "DELETE" });
            setComments(prev => prev.filter(c => c.id !== commentId));
            loadAllData();
        } catch (err) {
            alert("Помилка видалення коментаря");
        }
    }

    if (!isAdmin) return null;

    return (
        <div className="page">
            <h1>Панель адміністратора</h1>

            {stats && (
                <div className="admin-stats" style={{ display: "flex", gap: "20px", marginBottom: "30px", flexWrap: "wrap" }}>
                    <div className="stat-card">👥 Користувачів: {stats.users}</div>
                    <div className="stat-card">📚 Книг у бібліотеках: {stats.books}</div>
                    <div className="stat-card">💬 Коментарів: {stats.comments}</div>
                    <div className="stat-card">📖 Прочитано сторінок: {stats.pagesRead}</div>
                    <div className="stat-card">👑 Адмінів: {stats.admins}</div>
                </div>
            )}

            <div className="admin-tabs" style={{ marginBottom: "20px" }}>
                <button className={`btn ${activeTab === "users" ? "btn-primary" : "btn-outline"}`} onClick={() => setActiveTab("users")}>Користувачі</button>
                <button className={`btn ${activeTab === "books" ? "btn-primary" : "btn-outline"}`} onClick={() => setActiveTab("books")}>Книги</button>
                <button className={`btn ${activeTab === "comments" ? "btn-primary" : "btn-outline"}`} onClick={() => setActiveTab("comments")}>Коментарі</button>
                <button className="btn btn-outline" onClick={loadAllData}>🔄 Оновити</button>
            </div>

            {loading ? (
                <div>Завантаження...</div>
            ) : (
                <>
                    {activeTab === "users" && (
                        <div className="admin-users">
                            <h2>Користувачі ({users.length})</h2>
                            <table className="admin-table" style={{ width: "100%", borderCollapse: "collapse" }}>
                                <thead>
                                <tr>
                                    <th>Ім'я</th>
                                    <th>Email</th>
                                    <th>Роль</th>
                                    <th>Дата реєстрації</th>
                                    <th>Дії</th>
                                </tr>
                                </thead>
                                <tbody>
                                {users.map(u => (
                                    <tr key={u.id}>
                                        <td>{u.name}</td>
                                        <td>{u.email}</td>
                                        <td>
                                            <select value={u.role || "user"} onChange={(e) => changeUserRole(u.id, e.target.value)}>
                                                <option value="user">Користувач</option>
                                                <option value="admin">Адмін</option>
                                            </select>
                                        </td>
                                        <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                                        <td>
                                            <button className="btn btn-danger small" onClick={() => deleteUser(u.id)}>Видалити</button>
                                        </td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {activeTab === "books" && (
                        <div className="admin-books">
                            <h2>Книги в бібліотеках ({books.length})</h2>
                            <table className="admin-table">
                                <thead>
                                <tr>
                                    <th>Назва</th>
                                    <th>Автор</th>
                                    <th>Власник</th>
                                    <th>Статус</th>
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
                                        <td>
                                            <button className="btn btn-danger small" onClick={() => deleteBook(b.id)}>Видалити</button>
                                        </td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {activeTab === "comments" && (
                        <div className="admin-comments">
                            <h2>Коментарі ({comments.length})</h2>
                            {comments.map(c => (
                                <div key={c.id} className="comment-item" style={{ marginBottom: "15px", background: "#1a1a1a", padding: "10px", borderRadius: "8px" }}>
                                    <div><strong>{c.userName}</strong> ({c.userEmail})</div>
                                    <div>{c.text}</div>
                                    <div style={{ fontSize: "0.8rem", color: "#aaa" }}>{new Date(c.createdAt).toLocaleString()}</div>
                                    <button className="btn btn-danger small" onClick={() => deleteComment(c.id)}>Видалити</button>
                                </div>
                            ))}
                        </div>
                    )}
                </>
            )}
        </div>
    );
}

export default Admin;