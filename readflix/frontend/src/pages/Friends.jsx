// frontend/src/pages/Friends.jsx
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../services/api";
import { useAuth } from "../context/AuthContext";

function Friends() {
    const { user } = useAuth();
    const [searchQuery, setSearchQuery] = useState("");
    const [searchResults, setSearchResults] = useState([]);
    const [searching, setSearching] = useState(false);
    const [friends, setFriends] = useState([]);
    const [incomingRequests, setIncomingRequests] = useState([]);
    const [outgoingRequests, setOutgoingRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState("friends"); // friends, incoming, outgoing, search

    useEffect(() => {
        loadAllData();
    }, []);

    async function loadAllData() {
        try {
            const [friendsRes, incomingRes, outgoingRes] = await Promise.all([
                apiFetch("/friends"),
                apiFetch("/friends/requests/incoming"),
                apiFetch("/friends/requests/outgoing")
            ]);
            setFriends(friendsRes);
            setIncomingRequests(incomingRes);
            setOutgoingRequests(outgoingRes);
        } catch (err) {
            console.error("Помилка завантаження даних", err);
        } finally {
            setLoading(false);
        }
    }

    async function handleSearch() {
        if (!searchQuery.trim() || searchQuery.trim().length < 2) {
            setSearchResults([]);
            return;
        }
        setSearching(true);
        try {
            const data = await apiFetch(`/friends/search?q=${encodeURIComponent(searchQuery)}`);
            setSearchResults(data);
        } catch (err) {
            console.error(err);
            setSearchResults([]);
        } finally {
            setSearching(false);
        }
    }

    async function sendFriendRequest(userId) {
        try {
            await apiFetch(`/friends/request/${userId}`, { method: "POST" });
            alert("Запит надіслано");
            loadAllData();
            setSearchResults(prev => prev.map(u =>
                u.id === userId ? { ...u, requestSent: true } : u
            ));
        } catch (err) {
            alert(err.message || "Помилка надсилання запиту");
        }
    }

    async function acceptRequest(requestId) {
        try {
            await apiFetch(`/friends/request/${requestId}/accept`, { method: "POST" });
            loadAllData();
        } catch (err) {
            alert("Помилка прийняття запиту");
        }
    }

    async function rejectRequest(requestId) {
        try {
            await apiFetch(`/friends/request/${requestId}/reject`, { method: "POST" });
            loadAllData();
        } catch (err) {
            alert("Помилка відхилення запиту");
        }
    }

    async function cancelRequest(requestId) {
        try {
            await apiFetch(`/friends/request/${requestId}`, { method: "DELETE" });
            loadAllData();
        } catch (err) {
            alert("Помилка скасування запиту");
        }
    }

    async function removeFriend(friendId) {
        if (!window.confirm("Видалити друга?")) return;
        try {
            await apiFetch(`/friends/${friendId}`, { method: "DELETE" });
            loadAllData();
        } catch (err) {
            alert("Помилка видалення друга");
        }
    }

    if (loading) return <div className="page">Завантаження...</div>;

    return (
        <div className="page">
            <h1>Друзі</h1>

            <div className="friends-tabs">
                <button className={activeTab === "friends" ? "active" : ""} onClick={() => setActiveTab("friends")}>
                    Мої друзі ({friends.length})
                </button>
                <button className={activeTab === "incoming" ? "active" : ""} onClick={() => setActiveTab("incoming")}>
                    Вхідні запити ({incomingRequests.length})
                </button>
                <button className={activeTab === "outgoing" ? "active" : ""} onClick={() => setActiveTab("outgoing")}>
                    Вихідні ({outgoingRequests.length})
                </button>
                <button className={activeTab === "search" ? "active" : ""} onClick={() => setActiveTab("search")}>
                    Пошук
                </button>
            </div>

            <div className="friends-content">
                {activeTab === "friends" && (
                    <div className="friends-list">
                        {friends.length === 0 ? (
                            <p className="muted">У вас поки немає друзів</p>
                        ) : (
                            friends.map(friend => (
                                <div key={friend.id} className="friend-item">
                                    <div className="friend-avatar">
                                        {friend.avatar ? (
                                            <img src={friend.avatar} alt={friend.name} className="avatar-image small-avatar" />
                                        ) : (
                                            <span className="avatar-placeholder">{friend.name.charAt(0).toUpperCase()}</span>
                                        )}
                                    </div>
                                    <Link to={`/user/${friend.id}`} className="friend-name">
                                        {friend.name}
                                    </Link>
                                    <span className="friend-email">{friend.email}</span>
                                    <button className="btn btn-outline small" onClick={() => removeFriend(friend.id)}>
                                        Видалити
                                    </button>
                                </div>
                            ))
                        )}
                    </div>
                )}

                {activeTab === "incoming" && (
                    <div className="requests-list">
                        {incomingRequests.length === 0 ? (
                            <p className="muted">Немає вхідних запитів</p>
                        ) : (
                            incomingRequests.map(req => (
                                <div key={req.id} className="request-item">
                                    <div className="friend-avatar">
                                        {req.fromUser.avatar ? (
                                            <img src={req.fromUser.avatar} alt={req.fromUser.name} className="avatar-image small-avatar" />
                                        ) : (
                                            <span className="avatar-placeholder">{req.fromUser.name.charAt(0).toUpperCase()}</span>
                                        )}
                                    </div>
                                    <Link to={`/user/${req.fromUser.id}`} className="request-name">
                                        {req.fromUser.name}
                                    </Link>
                                    <span className="request-email">{req.fromUser.email}</span>
                                    <div className="request-actions">
                                        <button className="btn btn-primary small" onClick={() => acceptRequest(req.id)}>
                                            Прийняти
                                        </button>
                                        <button className="btn btn-outline small" onClick={() => rejectRequest(req.id)}>
                                            Відхилити
                                        </button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                )}

                {activeTab === "outgoing" && (
                    <div className="requests-list">
                        {outgoingRequests.length === 0 ? (
                            <p className="muted">Немає вихідних запитів</p>
                        ) : (
                            outgoingRequests.map(req => (
                                <div key={req.id} className="request-item">
                                    <div className="friend-avatar">
                                        {req.toUser.avatar ? (
                                            <img src={req.toUser.avatar} alt={req.toUser.name} className="avatar-image small-avatar" />
                                        ) : (
                                            <span className="avatar-placeholder">{req.toUser.name.charAt(0).toUpperCase()}</span>
                                        )}
                                    </div>
                                    <Link to={`/user/${req.toUser.id}`} className="request-name">
                                        {req.toUser.name}
                                    </Link>
                                    <span className="request-email">{req.toUser.email}</span>
                                    <button className="btn btn-outline small" onClick={() => cancelRequest(req.id)}>
                                        Скасувати
                                    </button>
                                </div>
                            ))
                        )}
                    </div>
                )}

                {activeTab === "search" && (
                    <div className="search-section-friends">
                        <div className="search-box-friends">
                            <span className="search-icon-friends">🔍</span>
                            <input
                                type="text"
                                placeholder="Введіть ім'я або email..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                                className="search-input-friends"
                            />
                            <button
                                className="btn btn-primary search-btn-friends"
                                onClick={handleSearch}
                                disabled={searching}
                            >
                                {searching ? "Пошук..." : "Знайти"}
                            </button>
                        </div>
                        <div className="search-results">
                            {searchResults.length === 0 && searchQuery.length >= 2 && !searching && (
                                <p className="muted" style={{ textAlign: "center", padding: "1rem" }}>
                                    Нічого не знайдено
                                </p>
                            )}
                            {searchResults.map(user => {
                                const isFriend = friends.some(f => f.id === user.id);
                                const outgoing = outgoingRequests.find(r => r.toUser.id === user.id);
                                const incoming = incomingRequests.find(r => r.fromUser.id === user.id);
                                return (
                                    <div key={user.id} className="search-result-item">
                                        <div className="friend-avatar">
                                            {user.avatar ? (
                                                <img src={user.avatar} alt={user.name} className="avatar-image small-avatar" />
                                            ) : (
                                                <span className="avatar-placeholder">{user.name.charAt(0).toUpperCase()}</span>
                                            )}
                                        </div>
                                        <Link to={`/user/${user.id}`} className="result-name">
                                            {user.name}
                                        </Link>
                                        <span className="result-email">{user.email}</span>
                                        {isFriend ? (
                                            <span className="badge">Друг</span>
                                        ) : outgoing ? (
                                            <span className="badge">Запит надіслано</span>
                                        ) : incoming ? (
                                            <button className="btn btn-primary small" onClick={() => acceptRequest(incoming.id)}>
                                                Прийняти запит
                                            </button>
                                        ) : (
                                            <button className="btn btn-primary small" onClick={() => sendFriendRequest(user.id)}>
                                                Додати в друзі
                                            </button>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default Friends;