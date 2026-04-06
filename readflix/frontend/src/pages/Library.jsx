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
  const [navigatingId, setNavigatingId] = useState(null); // для индикатора загрузки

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

  // Функция для поиска Google Books ID по названию и автору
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

  // Обработчик клика по книге
  async function handleBookClick(book) {
    if (book.googleBooksId) {
      // Если ID уже есть – сразу переходим
      navigate(`/book/${book.googleBooksId}`);
      return;
    }

    // Если ID нет – пытаемся найти через API
    setNavigatingId(book.id);
    try {
      const foundId = await findGoogleBooksId(book.title, book.author);
      if (foundId) {
        // Можно сохранить найденный ID в БД для будущих кликов (опционально)
        // Для этого потребуется отдельный PATCH-запрос, но для простоты просто переходим
        navigate(`/book/${foundId}`);
      } else {
        alert(`Не удалось найти книгу "${book.title}" в Google Books`);
      }
    } catch (err) {
      console.error(err);
      alert("Ошибка поиска книги");
    } finally {
      setNavigatingId(null);
    }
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

        <div className="library-grid">
          {books.map((b) => (
              <div key={b.id} className="library-card">
                {/* Обложка кликабельна */}
                {b.cover && (
                    <div
                        onClick={() => handleBookClick(b)}
                        style={{ cursor: "pointer" }}
                    >
                      <img src={b.cover} className="library-cover" alt={b.title} />
                    </div>
                )}

                {/* Название кликабельно */}
                <h3
                    onClick={() => handleBookClick(b)}
                    style={{
                      cursor: "pointer",
                      color: "#007bff",
                      textDecoration: "underline",
                    }}
                >
                  {b.title}
                  {navigatingId === b.id && " (поиск...)"}
                </h3>

                <p>{b.author}</p>
                <p>{b.pages} pages</p>

                <div className="progress">
                  <div
                      className="progress-bar"
                      style={{ width: (b.progress || 0) + "%" }}
                  />
                </div>

                <div className="library-controls">
                  <button
                      className="btn btn-outline"
                      onClick={() =>
                          updateProgress(b.id, Math.min((b.progress || 0) + 10, 100))
                      }
                  >
                    +10%
                  </button>
                  <button
                      className="btn btn-outline"
                      onClick={() =>
                          updateProgress(b.id, Math.max((b.progress || 0) - 10, 0))
                      }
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

        {showModal && (
            <AddBookModal close={() => setShowModal(false)} refresh={loadBooks} />
        )}
      </div>
  );
}

export default Library;