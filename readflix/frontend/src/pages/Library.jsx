import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiFetch } from "../services/api";
import AddBookModal from "../components/AddBookModal";

function Library() {
  const [books, setBooks] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [searchingBookId, setSearchingBookId] = useState(null);
  const [manualIdBook, setManualIdBook] = useState(null); // для ручного вводу ID
  const navigate = useNavigate();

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
      await apiFetch("/library/" + id, { method: "DELETE" });
      loadBooks();
    } catch (err) {
      console.error(err);
    }
  }

  // Функція оновлення книги з Google даними
  async function updateBookWithGoogleData(bookId, googleBooksId, cover = "", pages = 0) {
    await apiFetch(`/library/${bookId}`, {
      method: "PATCH",
      body: JSON.stringify({ googleBooksId, cover, pages }),
    });
    setBooks(prev =>
        prev.map(b => b.id === bookId ? { ...b, googleBooksId, cover, pages } : b)
    );
    navigate(`/book/${googleBooksId}`);
  }

  // Пошук в Google Books
  async function searchAndSelect(book) {
    setSearchingBookId(book.id);
    const query = `${book.title} ${book.author}`;
    try {
      const response = await fetch(
          `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=5`
      );
      const data = await response.json();
      if (data.items && data.items.length > 0) {
        // Показуємо вікно вибору
        setManualIdBook({ bookId: book.id, items: data.items });
      } else {
        alert(`Не знайдено книг за запитом "${query}". Спробуйте ввести Google Books ID вручну.`);
        setManualIdBook({ bookId: book.id, items: [] }); // дозволити ручне введення
      }
    } catch (err) {
      console.error(err);
      alert("Помилка пошуку. Спробуйте ввести Google Books ID вручну.");
      setManualIdBook({ bookId: book.id, items: [] });
    } finally {
      setSearchingBookId(null);
    }
  }

  function handleBookClick(book) {
    if (book.googleBooksId) {
      navigate(`/book/${book.googleBooksId}`);
    } else {
      searchAndSelect(book);
    }
  }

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
        <h1>My Library</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>Додати книгу</button>

        <div className="library-grid">
          {books.map((b) => (
              <div key={b.id} className="library-card">
                {b.cover && <img src={b.cover} className="library-cover" alt={b.title} />}
                <div
                    onClick={() => handleBookClick(b)}
                    style={{ cursor: 'pointer', textDecoration: 'none', color: 'inherit' }}
                >
                  <h3>{b.title} {searchingBookId === b.id && "🔍"}</h3>
                </div>
                <p>{b.author}</p>
                <p>{b.pages} pages</p>

                <div className="progress">
                  <div className="progress-bar" style={{ width: (b.progress || 0) + "%" }} />
                </div>

                <div className="library-controls">
                  <button className="btn btn-outline" onClick={() => updateProgress(b.id, Math.min((b.progress || 0) + 10, 100))}>+10%</button>
                  <button className="btn btn-outline" onClick={() => updateProgress(b.id, Math.max((b.progress || 0) - 10, 0))}>-10%</button>
                  <button className="btn btn-danger" onClick={() => deleteBook(b.id)}>Видалити</button>
                </div>
              </div>
          ))}
        </div>

        {showModal && <AddBookModal close={() => setShowModal(false)} refresh={loadBooks} />}

        {/* Модальне вікно для вибору або ручного вводу ID */}
        {manualIdBook && (
            <div className="modal" style={{ display: 'block', maxWidth: '600px' }}>
              <h3>Виберіть книгу або введіть Google Books ID вручну</h3>
              {manualIdBook.items.length > 0 ? (
                  <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                    {manualIdBook.items.map((item, idx) => (
                        <div key={idx} style={{ display: 'flex', gap: '10px', marginBottom: '10px', borderBottom: '1px solid #ccc', padding: '10px' }}>
                          {item.volumeInfo?.imageLinks?.thumbnail && (
                              <img src={item.volumeInfo.imageLinks.thumbnail} alt="" style={{ width: '50px' }} />
                          )}
                          <div>
                            <strong>{item.volumeInfo?.title}</strong><br />
                            {item.volumeInfo?.authors?.join(', ')}<br />
                            <button
                                className="btn btn-primary"
                                onClick={async () => {
                                  const cover = item.volumeInfo?.imageLinks?.thumbnail || "";
                                  const pages = item.volumeInfo?.pageCount || 0;
                                  await updateBookWithGoogleData(manualIdBook.bookId, item.id, cover, pages);
                                  setManualIdBook(null);
                                }}
                            >
                              Вибрати
                            </button>
                          </div>
                        </div>
                    ))}
                  </div>
              ) : (
                  <p>Не знайдено результатів. Введіть ID з Google Books:</p>
              )}
              <div style={{ marginTop: '10px' }}>
                <input
                    type="text"
                    placeholder="Google Books ID (наприклад, ai1WDwAAQBAJ)"
                    id="manualGoogleId"
                    style={{ width: '100%', padding: '8px' }}
                />
                <button
                    className="btn btn-primary"
                    style={{ marginTop: '10px' }}
                    onClick={async () => {
                      const input = document.getElementById('manualGoogleId');
                      const googleBooksId = input.value.trim();
                      if (googleBooksId) {
                        // Спробуємо отримати обкладинку та сторінки через Google Books API
                        try {
                          const res = await fetch(`https://www.googleapis.com/books/v1/volumes/${googleBooksId}`);
                          const bookData = await res.json();
                          const cover = bookData.volumeInfo?.imageLinks?.thumbnail || "";
                          const pages = bookData.volumeInfo?.pageCount || 0;
                          await updateBookWithGoogleData(manualIdBook.bookId, googleBooksId, cover, pages);
                        } catch (err) {
                          await updateBookWithGoogleData(manualIdBook.bookId, googleBooksId, "", 0);
                        }
                        setManualIdBook(null);
                      } else {
                        alert("Введіть ID");
                      }
                    }}
                >
                  Зберегти ID та перейти
                </button>
              </div>
              <button className="btn btn-outline" onClick={() => setManualIdBook(null)} style={{ marginTop: '10px' }}>Скасувати</button>
            </div>
        )}
      </div>
  );
}

export default Library;