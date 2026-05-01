// frontend/src/components/BookCard.jsx
import { Link } from "react-router-dom";
import { apiFetch } from "../services/api";
import { useState } from "react";

function BookCard({ book, onAdd }) {
    const [imageError, setImageError] = useState(false);
    const [isHovered, setIsHovered] = useState(false);
    const [isAdding, setIsAdding] = useState(false);

    // Виправлення 3: використовуємо book.cover з чітким fallback
    const coverUrl = imageError || !book.cover
        ? "https://via.placeholder.com/200x300?text=No+Cover"
        : book.cover;

    const handleAddToLibrary = async (e) => {
        e.preventDefault();
        e.stopPropagation();

        const token = localStorage.getItem("token");
        if (!token) {
            alert("Ви не авторизовані. Будь ласка, увійдіть.");
            return;
        }

        setIsAdding(true);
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
                alert("Помилка додавання книги");
            }
        } finally {
            setIsAdding(false);
        }
    };

    return (
        <Link
            to={`/book/${book.id}`}
            className="book-card-enhanced"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            <div className="book-card-image-wrapper">
                <img
                    src={coverUrl}
                    alt={book.title}
                    className="book-card-image"
                    referrerPolicy="no-referrer"
                    onError={() => setImageError(true)}
                    loading="lazy"
                />
                {isHovered && (
                    <div className="book-card-overlay">
                        <button
                            className="btn btn-primary btn-add-card"
                            onClick={handleAddToLibrary}
                            disabled={isAdding}
                        >
                            {isAdding ? "..." : "+ Бібліотека"}
                        </button>
                    </div>
                )}
            </div>
            <div className="book-card-info">
                <h4 className="book-card-title">{book.title}</h4>
                <p className="book-card-author">
                    {book.authors?.[0] || "Невідомий автор"}
                </p>
            </div>
        </Link>
    );
}

export default BookCard;