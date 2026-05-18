import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { loginUser } from "../services/auth";
import { useAuth } from "../context/AuthContext";

function Login() {
    const [form, setForm] = useState({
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
            const data = await loginUser(form);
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
                <h1>Увійти</h1>

                {error && <div className="error-box">{error}</div>}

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
                    Увійти
                </button>

                <p className="muted">
                    Немає акаунта? <Link to="/register">Створи його</Link>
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

export default Login;