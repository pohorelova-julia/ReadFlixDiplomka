// frontend/src/pages/LibraryBookPage.jsx
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { apiFetch } from "../services/api";
import CommentsSection from "../components/CommentsSection";

function LibraryBookPage() {
    const { id } = useParams(); // ID запису в бібліотеці
    const navigate = useNavigate();
    const [book, setBook] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        async function loadBook() {
            try {
                const data = await apiFetch(`/library/${id}`);
                setBook(data);
            } catch (err) {
                console.error(err);
                setError(err.message || "Не вдалося завантажити книгу");
            } finally {
                setLoading(false);
            }
        }
        loadBook();
    }, [id]);

    if (loading) return <div className="page">Завантаження...</div>;
    if (error) return <div className="page error-message">{error}</div>;
    if (!book) return <div className="page">Книгу не знайдено</div>;

    return (
        <div className="book-page">
            <div className="book-page-content">
                <div className="book-page-left">
                    <img
                        src={book.cover || "https://via.placeholder.com/280x400?text=No+Cover"}
                        alt={book.title}
                        className="book-page-cover"
                    />
                </div>
                <div className="book-page-info">
                    <p className="hero-label">МОЯ КНИГА</p>
                    <h1>{book.title}</h1>
                    <p className="book-authors">{book.author}</p>
                    <div className="book-tags">
                        <span>{book.pages || 0} стор.</span>
                        <span>{book.type === "pdf" ? "PDF" : "Друк"}</span>
                        <span>Додано: {new Date(book.createdAt).toLocaleDateString()}</span>
                    </div>
                    <div className="book-description">
                        <p>Книга завантажена вами. Натисніть "Читати онлайн", щоб відкрити її у вбудованому переглядачі.</p>
                    </div>

                    <div className="hero-actions">
                        <button
                            className="btn btn-primary"
                            onClick={() => navigate(`/pdf-reader/${book.id}`)}
                        >
                            Читати онлайн
                        </button>
                        <button
                            className="btn btn-secondary"
                            onClick={() => navigate("/library")}
                        >
                            До бібліотеки
                        </button>
                    </div>
                </div>
            </div>
            <CommentsSection bookId={id} />
        </div>
    );
}

export default LibraryBookPage;