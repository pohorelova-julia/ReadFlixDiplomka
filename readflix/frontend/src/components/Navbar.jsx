// frontend/src/components/Navbar.jsx
import { Link, useNavigate } from "react-router-dom";
import { useState, useRef, useEffect } from "react";
import { useAuth } from "../context/AuthContext";

function Navbar() {
    const { user, logout, isAdmin } = useAuth();
    const navigate = useNavigate();
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const dropdownRef = useRef(null);

    useEffect(() => {
        function handleClickOutside(event) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setDropdownOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleLogout = () => {
        logout();
        navigate("/login");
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
                            <span className="user-name">{user.name}</span>
                            <span className={`dropdown-arrow ${dropdownOpen ? "open" : ""}`}>▼</span>
                        </button>
                        {dropdownOpen && (
                            <div className="dropdown-menu">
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