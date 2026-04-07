// frontend/src/components/BookCard.jsx
import { Link } from "react-router-dom";
import { apiFetch } from "../services/api";

function BookCard({ book, onAdd }) {
    const handleAddToLibrary = async (e) => {
        e.preventDefault();
        e.stopPropagation();

        // Перевірка: чи є токен?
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
                    cover: book.image,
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
            <img src={book.image} alt={book.title} className="book-cover" />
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