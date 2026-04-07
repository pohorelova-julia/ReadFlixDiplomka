// frontend/src/pages/Library.jsx
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiFetch } from "../services/api";
import AddBookModal from "../components/AddBookModal";
import ProgressModal from "../components/ProgressModal";

function Library() {
  const navigate = useNavigate();
  const [books, setBooks] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [selectedBook, setSelectedBook] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loadingAuth, setLoadingAuth] = useState(true);

  // Функція форматування часу (години + хвилини)
  function formatTime(minutes) {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours === 0) return `${mins} хв`;
    if (mins === 0) return `${hours} год`;
    return `${hours} год ${mins} хв`;
  }

  useEffect(() => {
    const token = localStorage.getItem("token");
    setIsAuthenticated(!!token);
    setLoadingAuth(false);
  }, []);

  useEffect(() => {
    if (isAuthenticated) loadBooks();
  }, [isAuthenticated]);

  async function loadBooks() {
    try {
      const data = await apiFetch("/library");
      const booksWithProgress = await Promise.all(
          data.map(async (book) => {
            const bookId = book.googleBooksId || book.id;
            try {
              const progress = await apiFetch(`/progress/${bookId}`);
              return { ...book, pagesRead: progress.pagesRead || 0, totalMinutes: progress.totalMinutes || 0 };
            } catch {
              return { ...book, pagesRead: 0, totalMinutes: 0 };
            }
          })
      );
      setBooks(booksWithProgress);
    } catch (err) {
      if (err.status === 401) {
        localStorage.removeItem("token");
        setIsAuthenticated(false);
      }
    }
  }

  const updateBookProgress = (bookId, newPagesRead, newTotalMinutes) => {
    setBooks((prevBooks) =>
        prevBooks.map((b) =>
            b.id === bookId
                ? { ...b, pagesRead: newPagesRead, totalMinutes: newTotalMinutes }
                : b
        )
    );
  };

  async function deleteBook(id) {
    try {
      await apiFetch("/library/" + id, { method: "DELETE" });
      loadBooks();
    } catch (err) {
      console.error(err);
    }
  }

  function handleBookClick(book) {
    if (book.googleBooksId) {
      navigate(`/book/${book.googleBooksId}`);
    } else {
      alert("Для цієї книги немає сторінки деталей");
    }
  }

  async function handleReadBook(book) {
    if (book.googleBooksId) {
      try {
        const res = await fetch(`https://www.googleapis.com/books/v1/volumes/${book.googleBooksId}`);
        const data = await res.json();
        const previewLink = data.volumeInfo?.previewLink;
        if (previewLink) window.open(previewLink, "_blank");
        else alert("Для цієї книги немає попереднього перегляду в Google Books");
      } catch {
        alert("Не вдалося отримати посилання для читання");
      }
    } else if (book.filePath && book.type === "pdf") {
      window.open(`http://localhost:5000${book.filePath}`, "_blank");
    } else if (book.filePath) {
      alert("Читання цього формату поки не підтримується. Використовуйте PDF.");
    } else {
      alert("Немає способу прочитати цю книгу");
    }
  }

  function getPercent(book) {
    if (!book.pages || book.pages === 0) return 0;
    const read = book.pagesRead || 0;
    return Math.min(100, Math.round((read / book.pages) * 100));
  }

  const openProgressModal = (book) => {
    setSelectedBook(book);
    setShowProgressModal(true);
  };

  if (loadingAuth) return <div className="page">Завантаження...</div>;

  if (!isAuthenticated) {
    return (
        <div className="page unauthenticated-message">
          <h2>Ви не зареєстровані</h2>
          <p>Щоб користуватися бібліотекою, будь ласка, зареєструйтесь або увійдіть.</p>
          <div className="auth-buttons">
            <Link to="/register" className="btn btn-primary">Зареєструватися</Link>
            <Link to="/login" className="btn btn-outline">Увійти</Link>
          </div>
        </div>
    );
  }

  return (
      <div className="page">
        <h1>Моя Бібліотека</h1>
        <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>Додати книгу</button>

        {books.length === 0 ? (
            <p style={{ textAlign: "center", marginTop: "2rem" }}>
              У вашій бібліотеці ще немає книг. Додайте їх через кнопку вище або з головної сторінки.
            </p>
        ) : (
            <div className="library-grid">
              {books.map((b) => {
                const percent = getPercent(b);
                const timeSpent = formatTime(b.totalMinutes || 0);
                return (
                    <div key={b.id} className="library-card">
                      {b.cover ? (
                          <div onClick={() => b.googleBooksId && handleBookClick(b)} style={{ cursor: b.googleBooksId ? "pointer" : "default" }}>
                            <img src={b.cover} className="library-cover" alt={b.title} />
                          </div>
                      ) : (
                          <div className="library-cover-placeholder"><span>📖</span></div>
                      )}

                      {b.googleBooksId ? (
                          <h3 onClick={() => handleBookClick(b)} style={{ cursor: "pointer", color: "#007bff", textDecoration: "underline" }}>
                            {b.title}
                          </h3>
                      ) : (
                          <h3>{b.title}</h3>
                      )}
                      <p>{b.author}</p>

                      {/* Прогрес сторінок */}
                      <p>{b.pagesRead} / {b.pages} стор.</p>

                      {/* Витрачений час */}
                      <p>⏱ {timeSpent}</p>

                      <div className="progress">
                        <div className="progress-bar" style={{ width: `${percent}%` }} />
                      </div>
                      <p className="progress-percent">{percent}% прочитано</p>

                      <div className="library-controls">
                        <button className="btn btn-outline small" onClick={() => openProgressModal(b)}>
                          Ваш прогрес
                        </button>
                        <button className="btn btn-danger small" onClick={() => deleteBook(b.id)}>Видалити</button>
                        <button className="btn btn-primary small" onClick={() => handleReadBook(b)}>Читати</button>
                      </div>
                    </div>
                );
              })}
            </div>
        )}

        {showAddModal && <AddBookModal close={() => setShowAddModal(false)} refresh={loadBooks} />}
        {showProgressModal && selectedBook && (
            <ProgressModal
                book={selectedBook}
                onClose={() => setShowProgressModal(false)}
                onSave={updateBookProgress}
            />
        )}
      </div>
  );
}

export default Library;