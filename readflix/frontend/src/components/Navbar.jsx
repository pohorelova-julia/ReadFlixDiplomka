// frontend/src/components/Navbar.jsx
import { Link, useNavigate } from "react-router-dom";
import { useState, useRef, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { apiFetch } from "../services/api";

function Navbar() {
    const { user, logout, isAdmin } = useAuth();
    const navigate = useNavigate();
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const dropdownRef = useRef(null);
    const [warningsCount, setWarningsCount] = useState(0);

    useEffect(() => {
        function handleClickOutside(event) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setDropdownOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    useEffect(() => {
        if (user) {
            apiFetch("/users/me/warnings")
                .then(data => setWarningsCount(data.length))
                .catch(() => setWarningsCount(0));
        } else {
            setWarningsCount(0);
        }
    }, [user]);

    const handleLogout = () => {
        logout();
        navigate("/login");
        setDropdownOpen(false);
    };

    const handleProfileClick = () => {
        navigate("/profile");
        setDropdownOpen(false);
    };

    const handleFriendsClick = () => {
        navigate("/friends");
        setDropdownOpen(false);
    };

    const handleWarningsClick = () => {
        navigate("/profile#warnings");
        setDropdownOpen(false);
    };

    const avatarUrl = user?.avatar;
    const userInitial = user?.name?.charAt(0).toUpperCase() || "?";

    return (
        <header className="navbar">
            <div className="nav-left">
                <Link to="/" className="logo">
                    READFLIX
                </Link>

                <nav className="nav-links">
                    <Link to="/">Головна</Link>
                    <Link to="/library">Бібліотека</Link>
                    {isAdmin && <Link to="/admin">Адмінка</Link>}
                </nav>
            </div>

            <div className="nav-right">
                {user ? (
                    <div className="user-menu" ref={dropdownRef}>
                        <button
                            className="user-menu-button"
                            onClick={() => setDropdownOpen(!dropdownOpen)}
                        >
                            <span className="user-avatar">
                                {avatarUrl ? (
                                    <img src={avatarUrl} alt={user.name} className="avatar-image" />
                                ) : (
                                    userInitial
                                )}
                            </span>
                            <span className="user-name">
                                {user.name}
                                {warningsCount > 0 && (
                                    <span
                                        className="warnings-badge"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleWarningsClick();
                                        }}
                                        title="Переглянути попередження"
                                    >
                                        {warningsCount}
                                    </span>
                                )}
                            </span>
                            <span className={`dropdown-arrow ${dropdownOpen ? "open" : ""}`}>▼</span>
                        </button>
                        {dropdownOpen && (
                            <div className="dropdown-menu">
                                <button className="dropdown-item" onClick={handleProfileClick}>
                                    <span className="dropdown-item-icon">👤</span> Профіль
                                </button>
                                <button className="dropdown-item" onClick={handleFriendsClick}>
                                    <span className="dropdown-item-icon">👥</span> Друзі
                                </button>
                                {warningsCount > 0 && (
                                    <button className="dropdown-item warning-item-menu" onClick={handleWarningsClick}>
                                        <span className="dropdown-item-icon">⚠️</span> Попередження ({warningsCount})
                                    </button>
                                )}
                                <div className="dropdown-divider" />
                                <button className="dropdown-item" onClick={handleLogout}>
                                    <span className="dropdown-item-icon">🚪</span> Вийти
                                </button>
                            </div>
                        )}
                    </div>
                ) : (
                    <>
                        <Link className="btn btn-outline nav-auth-btn" to="/login">
                            Увійти
                        </Link>
                        <Link className="btn btn-primary nav-auth-btn" to="/register">
                            Реєстрація
                        </Link>
                    </>
                )}
            </div>
        </header>
    );
}

export default Navbar;