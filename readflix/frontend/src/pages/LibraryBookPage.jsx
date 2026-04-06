import { useEffect, useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { apiFetch } from "../services/api";

function LibraryBookPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const [book, setBook] = useState(location.state?.book || null);
    const [loading, setLoading] = useState(!book);
    const [searching, setSearching] = useState(false);

    // Завантаження книги, якщо немає в state (напр. перезавантаження)
    useEffect(() => {
        if (!book) {
            async function fetchBook() {
                try {
                    const data = await apiFetch(`/library/${id}`);
                    setBook(data);
                } catch (err) {
                    console.error(err);
                    if (err.status === 404) navigate("/library");
                } finally {
                    setLoading(false);
                }
            }
            fetchBook();
        } else {
            setLoading(false);
        }
    }, [id, book, navigate]);

    async function updateProgress(value) {
        try {
            await apiFetch(`/library/${id}`, {
                method: "PATCH",
                body: JSON.stringify({ progress: value }),
            });
            setBook({ ...book, progress: value });
        } catch (err) {
            console.error(err);
        }
    }

    async function deleteAndGoBack() {
        try {
            await apiFetch(`/library/${id}`, { method: "DELETE" });
            navigate("/library");
        } catch (err) {
            console.error(err);
        }
    }

    async function autoFindOnlineVersion() {
        setSearching(true);
        try {
            const query = `${book.title} ${book.author}`.trim();
            const response = await fetch(
                `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=1`
            );
            const data = await response.json();
            if (data.items && data.items.length > 0) {
                const googleBook = data.items[0];
                const volumeInfo = googleBook.volumeInfo;
                const googleBooksId = googleBook.id;
                const cover = volumeInfo.imageLinks?.thumbnail || book.cover;
                const pages = volumeInfo.pageCount || book.pages;

                // Оновлюємо книгу на бекенді (тепер PATCH підтримує cover та pages)
                await apiFetch(`/library/${id}`, {
                    method: "PATCH",
                    body: JSON.stringify({ googleBooksId, cover, pages }),
                });

                // Перезавантажуємо книгу, щоб отримати свіжі дані
                const updatedBook = await apiFetch(`/library/${id}`);
                setBook(updatedBook);

                alert("Онлайн-версію знайдено! Тепер ви можете читати книгу.");
            } else {
                alert("Не вдалося знайти онлайн-версію. Спробуйте іншу назву або автора.");
            }
        } catch (err) {
            console.error(err);
            alert("Помилка пошуку. Спробуйте пізніше.");
        } finally {
            setSearching(false);
        }
    }

    function startReading() {
        if (book.googleBooksId) {
            navigate(`/reader/${book.googleBooksId}`);
        } else {
            if (window.confirm("Для цієї книги не знайдено онлайн-версію. Шукати автоматично?")) {
                autoFindOnlineVersion();
            }
        }
    }

    if (loading) return <div className="page">Завантаження...</div>;
    if (!book) return <div className="page">Книгу не знайдено</div>;

    return (
        <div className="page library-book-page">
            <button className="btn btn-outline" onClick={() => navigate("/library")}>
                ← Назад до бібліотеки
            </button>

            <div className="book-detail">
                {book.cover && <img src={book.cover} alt={book.title} className="book-detail-cover" />}
                <div className="book-detail-info">
                    <h1>{book.title}</h1>
                    <p className="book-author">{book.author}</p>
                    <p className="book-pages">{book.pages} сторінок</p>

                    <div className="progress-section">
                        <div className="progress-label">Прогрес читання: {book.progress || 0}%</div>
                        <div className="progress">
                            <div className="progress-bar" style={{ width: (book.progress || 0) + "%" }} />
                        </div>
                        <div className="progress-controls">
                            <button className="btn btn-outline" onClick={() => updateProgress(Math.min((book.progress || 0) + 10, 100))}>+10%</button>
                            <button className="btn btn-outline" onClick={() => updateProgress(Math.max((book.progress || 0) - 10, 0))}>-10%</button>
                        </div>
                    </div>

                    <div className="action-buttons">
                        <button className="btn btn-primary" onClick={startReading} disabled={searching}>
                            {searching ? "Пошук..." : (book.googleBooksId ? "Читати" : "🔍 Знайти онлайн-версію")}
                        </button>
                        <button className="btn btn-primary" onClick={() => updateProgress(100)} disabled={book.progress === 100}>
                            Позначити прочитаною
                        </button>
                        <button className="btn btn-danger" onClick={deleteAndGoBack}>Видалити книгу</button>
                    </div>

                    {!book.googleBooksId && !searching && (
                        <p className="info-text" style={{ marginTop: "1rem", color: "#666", fontSize: "0.9rem" }}>
                            💡 Натисніть "Знайти онлайн-версію", щоб автоматично отримати посилання для читання.
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
}

export default LibraryBookPage;