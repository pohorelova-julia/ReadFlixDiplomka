// frontend/src/pages/Library.jsx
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

  // Функція для переходу на сторінку деталей книги
  function handleBookClick(book) {
    if (book.googleBooksId) {
      navigate(`/book/${book.googleBooksId}`);
    } else {
      alert("Для цієї книги немає посилання на перегляд");
    }
  }

  // Нова функція для читання книги
  async function handleReadBook(book) {
    if (book.googleBooksId) {
      try {
        const res = await fetch(`https://www.googleapis.com/books/v1/volumes/${book.googleBooksId}`);
        const data = await res.json();
        const previewLink = data.volumeInfo?.previewLink;
        if (previewLink) {
          window.open(previewLink, '_blank');
        } else {
          alert('Для цієї книги немає попереднього перегляду в Google Books');
        }
      } catch (err) {
        console.error(err);
        alert('Не вдалося отримати посилання для читання');
      }
    } else if (book.filePath) {
      // Якщо книга завантажена як EPUB – можна реалізувати внутрішній читач
      alert('Читання завантажених книг поки не підтримується. Завантажте книгу з Google Books.');
    } else {
      alert('Немає способу прочитати цю книгу');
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

        {books.length === 0 ? (
            <p style={{ textAlign: "center", marginTop: "2rem" }}>
              У вашій бібліотеці ще немає книг. Додайте їх через кнопку вище або з головної сторінки.
            </p>
        ) : (
            <div className="library-grid">
              {books.map((b) => (
                  <div key={b.id} className="library-card">
                    {/* Обкладинка клікабельна */}
                    {b.cover && (
                        <div onClick={() => handleBookClick(b)} style={{ cursor: "pointer" }}>
                          <img src={b.cover} className="library-cover" alt={b.title} />
                        </div>
                    )}
                    {/* Назва клікабельна */}
                    <h3
                        onClick={() => handleBookClick(b)}
                        style={{ cursor: "pointer", color: "#007bff", textDecoration: "underline" }}
                    >
                      {b.title}
                    </h3>
                    <p>{b.author}</p>
                    <p>{b.pages} стор.</p>

                    <div className="progress">
                      <div
                          className="progress-bar"
                          style={{ width: (b.progress || 0) + "%" }}
                      />
                    </div>

                    <div className="library-controls">
                      <button
                          className="btn btn-outline small"
                          onClick={() => updateProgress(b.id, Math.min((b.progress || 0) + 10, 100))}
                      >
                        +10%
                      </button>
                      <button
                          className="btn btn-outline small"
                          onClick={() => updateProgress(b.id, Math.max((b.progress || 0) - 10, 0))}
                      >
                        -10%
                      </button>
                      <button
                          className="btn btn-danger small"
                          onClick={() => deleteBook(b.id)}
                      >
                        Видалити
                      </button>
                      {/* НОВА КНОПКА "ЧИТАТИ" */}
                      <button
                          className="btn btn-primary small"
                          onClick={() => handleReadBook(b)}
                      >
                        Читати
                      </button>
                    </div>
                  </div>
              ))}
            </div>
        )}

        {showModal && (
            <AddBookModal close={() => setShowModal(false)} refresh={loadBooks} />
        )}
      </div>
  );
}

export default Library;