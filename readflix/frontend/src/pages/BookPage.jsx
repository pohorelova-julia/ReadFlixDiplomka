// frontend/src/pages/BookPage.jsx
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { apiFetch } from "../services/api";

function BookPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [book, setBook] = useState(null);
    const [adding, setAdding] = useState(false);

    useEffect(() => {
        loadBook();
    }, [id]);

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
        } catch (err) {
            if (err.status === 409) {
                alert("Ця книга вже є у вашій бібліотеці");
            } else if (err.status === 401) {
                alert("Сесія закінчилась. Увійдіть знову.");
                localStorage.removeItem("token");
                navigate("/login");
            } else {
                alert("Помилка додавання книги: " + (err.message || "Невідома помилка"));
            }
        } finally {
            setAdding(false);
        }
    }

    async function startReading() {
        // Якщо є previewLink від Google Books – відкриваємо його
        if (book.previewLink) {
            window.open(book.previewLink, '_blank');
            return;
        }

        // Інакше – намагаємось додати книгу до бібліотеки і відкрити внутрішній читач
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
                <img src={book.image} alt={book.title} className="book-page-cover" />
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
                        {book.previewLink && (
                            <a
                                className="btn btn-outline"
                                href={book.previewLink}
                                target="_blank"
                                rel="noreferrer"
                            >
                                Preview
                            </a>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default BookPage;