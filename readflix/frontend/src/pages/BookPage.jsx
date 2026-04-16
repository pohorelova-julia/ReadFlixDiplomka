// frontend/src/pages/BookPage.jsx
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { apiFetch } from "../services/api";
import BookLibraryStats from "../components/BookLibraryStats";

function BookPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [book, setBook] = useState(null);
    const [adding, setAdding] = useState(false);
    const [progress, setProgress] = useState({ pagesRead: 0, totalMinutes: 0 });
    const [pagesInput, setPagesInput] = useState("");
    const [minutesInput, setMinutesInput] = useState("");
    const [savingProgress, setSavingProgress] = useState(false);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [statsKey, setStatsKey] = useState(0); // для оновлення статистики після додавання

    // Перевірка авторизації
    useEffect(() => {
        const token = localStorage.getItem("token");
        setIsAuthenticated(!!token);
    }, []);

    // Завантаження інформації про книгу
    useEffect(() => {
        async function loadBook() {
            try {
                const res = await fetch(`https://www.googleapis.com/books/v1/volumes/${id}`);
                const item = await res.json();
                const mappedBook = {
                    id: item.id,
                    title: item.volumeInfo?.title || "Без назви",
                    authors: item.volumeInfo?.authors || ["Невідомий автор"],
                    description: item.volumeInfo?.description || "Опис відсутній",
                    image: item.volumeInfo?.imageLinks?.thumbnail || "https://via.placeholder.com/128x190?text=No+Cover",
                    publishedDate: item.volumeInfo?.publishedDate || "",
                    categories: item.volumeInfo?.categories || [],
                    pageCount: item.volumeInfo?.pageCount || 0,
                    language: item.volumeInfo?.language || "",
                    previewLink: item.volumeInfo?.previewLink || "",
                };
                setBook(mappedBook);
            } catch (error) {
                console.error(error);
            }
        }
        loadBook();
    }, [id]);

    // Завантаження збереженого прогресу (якщо користувач авторизований)
    useEffect(() => {
        async function loadProgress() {
            if (!isAuthenticated || !book) return;
            try {
                const data = await apiFetch(`/progress/${id}`);
                setProgress({
                    pagesRead: data.pagesRead || 0,
                    totalMinutes: data.totalMinutes || 0,
                });
                setPagesInput((data.pagesRead || 0).toString());
                setMinutesInput((data.totalMinutes || 0).toString());
            } catch (err) {
                console.error("Не вдалося завантажити прогрес", err);
            }
        }
        if (book) loadProgress();
    }, [book, id, isAuthenticated]);

    async function addToLibrary() {
        if (!book) return;
        const token = localStorage.getItem("token");
        if (!token) {
            alert("Ви не авторизовані. Увійдіть, будь ласка.");
            return;
        }
        setAdding(true);
        try {
            await apiFetch("/library", {
                method: "POST",
                body: JSON.stringify({
                    title: book.title,
                    author: book.authors?.[0] || "Невідомий автор",
                    pages: book.pageCount || 0,
                    cover: book.image,
                    googleBooksId: book.id,
                    type: "online",
                }),
            });
            alert(`Книга "${book.title}" додана до вашої бібліотеки!`);
            setStatsKey(prev => prev + 1); // оновлюємо статистику
        } catch (err) {
            if (err.status === 409) {
                alert("Ця книга вже є у вашій бібліотеці");
            } else if (err.status === 401) {
                alert("Сесія закінчилась. Увійдіть знову.");
                localStorage.removeItem("token");
                setIsAuthenticated(false);
                navigate("/login");
            } else {
                alert("Помилка додавання книги: " + (err.message || "Невідома помилка"));
            }
        } finally {
            setAdding(false);
        }
    }

    async function startReading() {
        if (book.previewLink) {
            window.open(book.previewLink, '_blank');
            return;
        }
        try {
            await apiFetch("/library", {
                method: "POST",
                body: JSON.stringify({
                    title: book.title,
                    author: book.authors?.[0] || "Unknown",
                    pages: book.pageCount || 0,
                    cover: book.image,
                    googleBooksId: book.id,
                    type: "online",
                }),
            });
        } catch (err) {
            if (err.status !== 409) {
                console.log("Помилка додавання", err);
                alert("Не вдалося додати книгу перед читанням");
                return;
            }
        }
        navigate(`/reader/${book.id}`);
    }

    async function saveProgress() {
        if (!isAuthenticated) {
            alert("Увійдіть, щоб зберігати прогрес");
            return;
        }
        let newPages = parseInt(pagesInput, 10);
        let newMinutes = parseInt(minutesInput, 10);
        if (isNaN(newPages)) newPages = 0;
        if (isNaN(newMinutes)) newMinutes = 0;
        if (book.pageCount && newPages > book.pageCount) newPages = book.pageCount;
        if (newPages < 0) newPages = 0;
        if (newMinutes < 0) newMinutes = 0;

        setSavingProgress(true);
        try {
            await apiFetch("/progress", {
                method: "POST",
                body: JSON.stringify({
                    bookId: id,
                    pagesRead: newPages,
                    totalMinutes: newMinutes,
                }),
            });
            setProgress({ pagesRead: newPages, totalMinutes: newMinutes });
            alert("Прогрес збережено!");
        } catch (err) {
            console.error(err);
            alert("Помилка збереження прогресу");
        } finally {
            setSavingProgress(false);
        }
    }

    // Форматування часу (години + хвилини)
    function formatTime(minutes) {
        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;
        if (hours === 0) return `${mins} хв`;
        if (mins === 0) return `${hours} год`;
        return `${hours} год ${mins} хв`;
    }

    // Розрахунок відсотка
    const percentComplete = book?.pageCount
        ? Math.min(100, Math.round((progress.pagesRead / book.pageCount) * 100))
        : 0;

    if (!book) {
        return (
            <div className="page">
                <p className="loading">Завантаження книги...</p>
            </div>
        );
    }

    return (
        <div className="book-page">
            <div className="book-page-content">
                {/* Ліва колонка: обкладинка + статистика */}
                <div className="book-page-left">
                    <img src={book.image} alt={book.title} className="book-page-cover" />
                    <BookLibraryStats bookId={id} key={statsKey} />
                </div>

                {/* Права колонка: інформація про книгу */}
                <div className="book-page-info">
                    <p className="hero-label">КНИГА</p>
                    <h1>{book.title}</h1>
                    <p className="book-authors">{book.authors?.join(", ")}</p>
                    <div className="book-tags">
                        <span>{book.publishedDate || "—"}</span>
                        <span>{book.pageCount || 0} стор.</span>
                        <span>{book.language?.toUpperCase() || "—"}</span>
                    </div>
                    <div
                        className="book-description"
                        dangerouslySetInnerHTML={{ __html: book.description }}
                    />

                    {/* Блок прогресу */}
                    <div className="progress-stats">
                        <h3>Ваш прогрес читання</h3>
                        {!isAuthenticated ? (
                            <p className="muted">Увійдіть, щоб відстежувати прогрес читання.</p>
                        ) : (
                            <>
                                <div className="stats-grid">
                                    <div className="stat-card">
                                        <span className="stat-label">Прочитано сторінок</span>
                                        <span className="stat-value">{progress.pagesRead} / {book.pageCount || "?"}</span>
                                    </div>
                                    <div className="stat-card">
                                        <span className="stat-label">Відсоток</span>
                                        <span className="stat-value">{percentComplete}%</span>
                                    </div>
                                    <div className="stat-card">
                                        <span className="stat-label">Загальний час читання</span>
                                        <span className="stat-value">{formatTime(progress.totalMinutes)}</span>
                                    </div>
                                </div>

                                <div className="progress-form">
                                    <label>
                                        Прочитано сторінок:
                                        <input
                                            type="number"
                                            min="0"
                                            max={book.pageCount || undefined}
                                            value={pagesInput}
                                            onChange={(e) => setPagesInput(e.target.value)}
                                        />
                                    </label>
                                    <label>
                                        Витрачено часу (хвилини):
                                        <input
                                            type="number"
                                            min="0"
                                            value={minutesInput}
                                            onChange={(e) => setMinutesInput(e.target.value)}
                                        />
                                    </label>
                                    <button
                                        className="btn btn-primary"
                                        onClick={saveProgress}
                                        disabled={savingProgress}
                                    >
                                        {savingProgress ? "Збереження..." : "Оновити прогрес"}
                                    </button>
                                </div>
                            </>
                        )}
                    </div>

                    <div className="hero-actions">
                        <button className="btn btn-primary" onClick={startReading}>
                            Читати
                        </button>
                        <button
                            className="btn btn-secondary"
                            onClick={addToLibrary}
                            disabled={adding}
                        >
                            {adding ? "Додається..." : "Додати до бібліотеки"}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default BookPage;