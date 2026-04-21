import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { apiFetch } from "../services/api";

function Reader() {
    const { id } = useParams();
    const [content, setContent] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [bookInfo, setBookInfo] = useState(null);

    useEffect(() => {
        async function loadBookAndContent() {
            try {
                // Отримуємо метадані книги
                const book = await apiFetch(`/books/${id}`);
                setBookInfo(book);
                // Отримуємо текст
                const data = await apiFetch(`/books/${id}/content`);
                setContent(data.content);
            } catch (err) {
                console.error(err);
                setError(err.message || "Не вдалося завантажити книгу");
            } finally {
                setLoading(false);
            }
        }
        loadBookAndContent();
    }, [id]);

    if (loading) return <div className="reader-container">Завантаження тексту...</div>;
    if (error) return <div className="reader-container error">{error}</div>;

    return (
        <div className="reader-container">
            <div className="reader-header">
                <Link to={`/book/${id}`} className="btn btn-outline">← Назад до книги</Link>
                <h2>{bookInfo?.title}</h2>
                <p>{bookInfo?.authors?.join(", ")}</p>
            </div>
            <div className="reader-content">
                <pre className="book-text">{content}</pre>
            </div>
        </div>
    );
}

export default Reader;