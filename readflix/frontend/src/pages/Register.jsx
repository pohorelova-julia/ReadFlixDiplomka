import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { registerUser } from "../services/auth";
import { useAuth } from "../context/AuthContext";

function Register() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: ""
  });
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const { login } = useAuth();

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    try {
      const data = await registerUser(form);
      login(data);
      navigate("/");
    } catch (err) {
      setError(err.message);
    }
  }

  const handleGoogleLogin = () => {
    window.location.href = 'http://localhost:5000/api/auth/google';
  };

  return (
      <div className="auth-page">
        <form className="auth-form" onSubmit={handleSubmit}>
          <h1>Реєстрація</h1>

          {error && <div className="error-box">{error}</div>}

          <input
              type="text"
              placeholder="Ім'я"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
          />

          <input
              type="email"
              placeholder="Email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
          />

          <input
              type="password"
              placeholder="Пароль"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
          />

          <button className="btn btn-primary" type="submit">
            Створити акаунт
          </button>

          <p className="muted">
            Уже є акаунт? <Link to="/login">Увійти</Link>
          </p>

          <button
              type="button"
              onClick={handleGoogleLogin}
              className="btn btn-google"
          >
            <span className="google-icon">G</span>
            Увійти через Google
          </button>
        </form>
      </div>
  );
}

export default Register;