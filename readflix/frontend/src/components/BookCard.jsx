// frontend/src/components/BookCard.jsx
import { Link } from "react-router-dom";
import { apiFetch } from "../services/api";
import { useState } from "react";

function BookCard({ book, onAdd }) {
    const [imageError, setImageError] = useState(false);

    // Правильне джерело: спочатку cover, потім image (для сумісності), потім плейсхолдер
    const coverUrl = imageError
        ? "https://via.placeholder.com/128x190?text=No+Cover"
        : (book.cover || book.image || "https://via.placeholder.com/128x190?text=No+Cover");

    const handleAddToLibrary = async (e) => {
        e.preventDefault();
        e.stopPropagation();

        const token = localStorage.getItem("token");
        if (!token) {
            alert("Ви не авторизовані. Будь ласка, увійдіть.");
            return;
        }

        try {
            await apiFetch("/library", {
                method: "POST",
                body: JSON.stringify({
                    title: book.title,
                    author: book.authors?.[0] || "Невідомий автор",
                    pages: book.pageCount || 0,
                    cover: coverUrl,
                    googleBooksId: book.id,
                    type: "online",
                }),
            });
            alert(`Книга "${book.title}" додана до вашої бібліотеки!`);
            if (onAdd) onAdd(book.id);
        } catch (err) {
            console.error("Помилка додавання:", err);
            if (err.status === 409) {
                alert("Ця книга вже є у вашій бібліотеці");
            } else if (err.status === 401) {
                alert("Ваша сесія закінчилась. Увійдіть знову.");
                localStorage.removeItem("token");
                window.location.href = "/login";
            } else {
                alert("Помилка додавання книги: " + (err.message || "Невідома помилка"));
            }
        }
    };

    return (
        <Link to={`/book/${book.id}`} className="book-card">
            <img
                src={coverUrl}
                alt={book.title}
                className="book-cover"
                referrerPolicy="no-referrer"
                onError={() => setImageError(true)}
            />
            <div className="book-meta">
                <h3>{book.title}</h3>
                <p>{book.authors?.[0] || "Невідомий автор"}</p>
            </div>
            <button
                className="btn btn-primary small"
                onClick={handleAddToLibrary}
                style={{ margin: "10px", width: "calc(100% - 20px)" }}
            >
                + Додати до бібліотеки
            </button>
        </Link>
    );
}

export default BookCard;