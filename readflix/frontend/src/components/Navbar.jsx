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

    const goToWarnings = () => {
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
                    <Link to="/profile">Профіль</Link>
                    <Link to="/friends">Друзі</Link>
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
                                            goToWarnings();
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
                                {warningsCount > 0 && (
                                    <button className="dropdown-item warning-item-menu" onClick={goToWarnings}>
                                        ⚠️ Попередження ({warningsCount})
                                    </button>
                                )}
                                <button className="dropdown-item" onClick={handleLogout}>
                                    Вийти
                                </button>
                            </div>
                        )}
                    </div>
                ) : (
                    <>
                        <Link className="btn btn-outline" to="/login">
                            Увійти
                        </Link>
                        <Link className="btn btn-primary" to="/register">
                            Реєстрація
                        </Link>
                    </>
                )}
            </div>
        </header>
    );
}

export default Navbar;