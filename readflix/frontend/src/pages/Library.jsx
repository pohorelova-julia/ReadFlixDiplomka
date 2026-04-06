// Library.jsx
import { useEffect, useState } from "react";
import { Link } from "react-router-dom"; // припускаємо, що використовується react-router-dom
import { apiFetch } from "../services/api";
import AddBookModal from "../components/AddBookModal";

function Library() {
  const [books, setBooks] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loadingAuth, setLoadingAuth] = useState(true);

  // Перевірка автентифікації при завантаженні компонента
  useEffect(() => {
    const token = localStorage.getItem("token");
    setIsAuthenticated(!!token);
    setLoadingAuth(false);
  }, []);

  // Завантаження книг тільки якщо користувач автентифікований
  useEffect(() => {
    if (isAuthenticated) {
      loadBooks();
    }
  }, [isAuthenticated]);

  async function loadBooks() {
    try {
      const data = await apiFetch("/library");
      setBooks(data);
    } catch (err) {
      console.error(err);
      // Якщо отримали 401, скидаємо статус автентифікації
      if (err.status === 401) {
        localStorage.removeItem("token");
        setIsAuthenticated(false);
      }
    }
  }

  async function updateProgress(id, value) {
    try {
      await apiFetch("/library/" + id, {
        method: "PATCH",
        body: JSON.stringify({ progress: value }),
      });
      loadBooks();
    } catch (err) {
      console.error(err);
    }
  }

  async function deleteBook(id) {
    try {
      await apiFetch("/library/" + id, {
        method: "DELETE",
      });
      loadBooks();
    } catch (err) {
      console.error(err);
    }
  }

  // Поки перевіряємо статус автентифікації – показуємо завантаження
  if (loadingAuth) {
    return <div className="page">Завантаження...</div>;
  }

  // Якщо не автентифікований – показуємо повідомлення
  if (!isAuthenticated) {
    return (
        <div className="page unauthenticated-message">
          <h2>Ви не зареєстровані</h2>
          <p>Щоб користуватися бібліотекою, будь ласка, зареєструйтесь або увійдіть.</p>
          <div className="auth-buttons">
            <Link to="/register" className="btn btn-primary">
              Зареєструватися
            </Link>
            <Link to="/login" className="btn btn-outline">
              Увійти
            </Link>
          </div>
        </div>
    );
  }

  // Основний вміст для автентифікованих користувачів
  return (
      <div className="page">
        <h1>My Library</h1>

        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          Додати книгу
        </button>

        <div className="library-grid">
          {books.map((b) => (
              <div key={b.id} className="library-card">
                {b.cover && <img src={b.cover} className="library-cover" alt={b.title} />}
                <h3>{b.title}</h3>
                <p>{b.author}</p>
                <p>{b.pages} pages</p>

                <div className="progress">
                  <div className="progress-bar" style={{ width: (b.progress || 0) + "%" }} />
                </div>

                <div className="library-controls">
                  <button
                      className="btn btn-outline"
                      onClick={() => updateProgress(b.id, Math.min((b.progress || 0) + 10, 100))}
                  >
                    +10%
                  </button>
                  <button
                      className="btn btn-outline"
                      onClick={() => updateProgress(b.id, Math.max((b.progress || 0) - 10, 0))}
                  >
                    -10%
                  </button>
                  <button className="btn btn-danger" onClick={() => deleteBook(b.id)}>
                    Видалити
                  </button>
                </div>
              </div>
          ))}
        </div>

        {showModal && <AddBookModal close={() => setShowModal(false)} refresh={loadBooks} />}
      </div>
  );
}

export default Library;