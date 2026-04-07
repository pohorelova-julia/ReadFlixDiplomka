// Library.jsx
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiFetch } from "../services/api";
import AddBookModal from "../components/AddBookModal";

function Library() {
  const navigate = useNavigate();
  const [books, setBooks] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [navigatingId, setNavigatingId] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    setIsAuthenticated(!!token);
    setLoadingAuth(false);
  }, []);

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

  // Функция поиска Google Books ID – оставлена, но не используется для отображения
  async function findGoogleBooksId(title, author) {
    const query = `${title} ${author}`.trim();
    const res = await fetch(
        `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=1`
    );
    const data = await res.json();
    if (data.items && data.items.length > 0) {
      return data.items[0].id;
    }
    return null;
  }

  async function handleBookClick(book) {
    // Переход на страницу книги отключён
    alert("Перегляд книг тимчасово вимкнено");
    return;
  }

  if (loadingAuth) {
    return <div className="page">Завантаження...</div>;
  }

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

  return (
      <div className="page">
        <h1>My Library</h1>

        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          Додати книгу
        </button>

        {/* Отображение книг полностью скрыто */}
        <div style={{ textAlign: "center", marginTop: "2rem" }}>
          <p>Список книг приховано. Ви можете додавати нові книги через кнопку вище.</p>
          <p>Додані книги зберігаються в базі даних, але не відображаються на екрані.</p>
        </div>

        {/* Скрытый список книг (закомментирован) – если нужно будет вернуть, раскомментируйте */}
        {/*
      <div className="library-grid">
        {books.map((b) => (
          <div key={b.id} className="library-card">
            ...
          </div>
        ))}
      </div>
      */}

        {showModal && (
            <AddBookModal close={() => setShowModal(false)} refresh={loadBooks} />
        )}
      </div>
  );
}

export default Library;