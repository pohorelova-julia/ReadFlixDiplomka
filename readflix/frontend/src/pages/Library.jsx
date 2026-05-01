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
  const [filterStatus, setFilterStatus] = useState("all");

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
      // Для кожної книги перевіряємо, чи є в localStorage реальна кількість сторінок
      const booksWithPages = data.map((book) => {
        const bookId = book.googleBooksId || book.id;
        // Якщо в book.pages = 0, шукаємо в localStorage
        if (!book.pages || book.pages === 0) {
          const storedPages = localStorage.getItem(`reading_total_pages_${bookId}`);
          if (storedPages) {
            return { ...book, pages: parseInt(storedPages, 10) };
          }
        }
        return book;
      });

      // Завантажуємо прогрес для кожної книги
      const booksWithProgress = await Promise.all(
          booksWithPages.map(async (book) => {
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

  function handleReadBook(book) {
    if (book.googleBooksId) {
      navigate(`/reader/${book.googleBooksId}`);
    } else if (book.filePath && book.type === "pdf") {
      navigate(`/pdf-reader/${book.id}`);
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

  async function updateBookStatus(bookId, newStatus) {
    try {
      await apiFetch(`/library/${bookId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: newStatus }),
      });
      setBooks(prevBooks =>
          prevBooks.map(b => (b.id === bookId ? { ...b, status: newStatus } : b))
      );
    } catch (err) {
      console.error("Помилка оновлення статусу", err);
      alert("Не вдалося змінити статус");
    }
  }

  const filteredBooks = books.filter(book => {
    if (filterStatus === "all") return true;
    return book.status === filterStatus;
  });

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
        <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
          Додати книгу
        </button>

        <div className="library-filters" style={{ margin: "20px 0", display: "flex", gap: "10px" }}>
          <button
              className={`btn ${filterStatus === "all" ? "btn-primary" : "btn-secondary"}`}
              onClick={() => setFilterStatus("all")}
          >
            Всі
          </button>
          <button
              className={`btn ${filterStatus === "in_progress" ? "btn-primary" : "btn-secondary"}`}
              onClick={() => setFilterStatus("in_progress")}
          >
            В процесі
          </button>
          <button
              className={`btn ${filterStatus === "completed" ? "btn-primary" : "btn-secondary"}`}
              onClick={() => setFilterStatus("completed")}
          >
            Прочитано
          </button>
          <button
              className={`btn ${filterStatus === "planned" ? "btn-primary" : "btn-secondary"}`}
              onClick={() => setFilterStatus("planned")}
          >
            В планах
          </button>
        </div>

        {filteredBooks.length === 0 ? (
            <p style={{ textAlign: "center", marginTop: "2rem" }}>
              {filterStatus === "all"
                  ? "У вашій бібліотеці ще немає книг."
                  : "Немає книг у цій категорії."}
            </p>
        ) : (
            <div className="library-grid">
              {filteredBooks.map((b) => {
                const percent = getPercent(b);
                const timeSpent = formatTime(b.totalMinutes || 0);
                const detailUrl = b.googleBooksId
                    ? `/book/${b.googleBooksId}`
                    : `/library-book/${b.id}`;

                // Показуємо реальну кількість сторінок (оновлену з localStorage або оригінальну)
                const totalPages = b.pages || 0;

                return (
                    <div key={b.id} className="library-card">
                      {b.cover ? (
                          <Link to={detailUrl}>
                            <img
                                src={b.cover}
                                className="library-cover"
                                alt={b.title}
                                referrerPolicy="no-referrer"
                            />
                          </Link>
                      ) : (
                          <Link to={detailUrl}>
                            <div className="library-cover-placeholder">
                              <span>📖</span>
                            </div>
                          </Link>
                      )}

                      <Link to={detailUrl} style={{ textDecoration: "none", color: "white" }}>
                        <h3>{b.title}</h3>
                      </Link>
                      <p>{b.author}</p>

                      <select
                          value={b.status || "in_progress"}
                          onChange={(e) => updateBookStatus(b.id, e.target.value)}
                          style={{ marginBottom: "10px", width: "100%", padding: "5px", borderRadius: "4px" }}
                      >
                        <option value="in_progress">В процесі</option>
                        <option value="completed">Прочитано</option>
                        <option value="planned">В планах</option>
                      </select>

                      <p>
                        {b.pagesRead || 0} / {totalPages > 0 ? totalPages : "?"} стор.
                      </p>
                      <p>⏱ {timeSpent}</p>

                      <div className="progress">
                        <div className="progress-bar" style={{ width: `${percent}%` }} />
                      </div>
                      <p className="progress-percent">{percent}% прочитано</p>

                      <div className="library-controls">
                        <button
                            className="btn btn-outline small"
                            onClick={() => openProgressModal(b)}
                        >
                          Ваш прогрес
                        </button>
                        <button
                            className="btn btn-danger small"
                            onClick={() => deleteBook(b.id)}
                        >
                          Видалити
                        </button>
                        <button
                            className="btn btn-primary small"
                            onClick={() => handleReadBook(b)}
                        >
                          Читати
                        </button>
                      </div>
                    </div>
                );
              })}
            </div>
        )}

        {showAddModal && (
            <AddBookModal close={() => setShowAddModal(false)} refresh={loadBooks} />
        )}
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