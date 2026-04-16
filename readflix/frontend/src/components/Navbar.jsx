import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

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

        </nav>
      </div>

      <div className="nav-right">
        {user ? (
          <>
            <span className="user-badge">{user.name}</span>
            <button
              className="btn btn-outline"
              onClick={() => {
                logout();
                navigate("/login");
              }}
            >
              Вийти
            </button>
          </>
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