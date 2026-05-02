import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

function OAuthSuccess() {
    const navigate = useNavigate();
    const { login } = useAuth();

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const token = params.get('token');
        const userString = params.get('user');

        if (token && userString) {
            const user = JSON.parse(decodeURIComponent(userString));
            localStorage.setItem('token', token);
            localStorage.setItem('user', JSON.stringify(user));
            login({ token, user });
            navigate('/profile'); // або головна
        } else {
            navigate('/login?error=auth_failed');
        }
    }, [navigate, login]);

    return <div>Вхід виконується...</div>;
}

export default OAuthSuccess;