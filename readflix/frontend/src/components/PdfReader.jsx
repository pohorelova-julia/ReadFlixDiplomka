import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Document, Page, pdfjs } from "react-pdf";
import { apiFetch } from "../services/api";

// Імпорт CSS – для коректного відображення тексту та анотацій
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;
function PdfReader() {
    const { id } = useParams(); // це ID книги з бібліотеки (не googleBooksId)
    const navigate = useNavigate();
    const [book, setBook] = useState(null);
    const [numPages, setNumPages] = useState(null);
    const [pageNumber, setPageNumber] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        async function loadBook() {
            try {
                const data = await apiFetch(`/library/${id}`);
                setBook(data);
                // Завантажуємо збережений прогрес
                const progressData = await apiFetch(`/progress/${data.googleBooksId || data.id}`);
                const savedPage = progressData?.pagesRead || 1;
                setPageNumber(savedPage);
            } catch (err) {
                console.error(err);
                setError(err.message || "Не вдалося завантажити книгу");
            } finally {
                setLoading(false);
            }
        }
        loadBook();
    }, [id]);

    const onDocumentLoadSuccess = ({ numPages }) => {
        setNumPages(numPages);
    };

    const changePage = (newPage) => {
        if (newPage < 1) newPage = 1;
        if (numPages && newPage > numPages) newPage = numPages;
        setPageNumber(newPage);
        saveProgress(newPage);
    };

    const saveProgress = async (page) => {
        if (saving) return;
        setSaving(true);
        try {
            await apiFetch("/progress", {
                method: "POST",
                body: JSON.stringify({
                    bookId: book.googleBooksId || book.id,
                    pagesRead: page,
                    totalMinutes: 0, // можна додати підрахунок часу
                }),
            });
        } catch (err) {
            console.error("Помилка збереження прогресу", err);
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <div className="reader-container">Завантаження...</div>;
    if (error) return <div className="reader-container error">{error}</div>;
    if (!book || !book.filePath) {
        return (
            <div className="reader-container error">
                <p>Файл книги не знайдено.</p>
                <button className="btn btn-primary" onClick={() => navigate("/library")}>
                    До бібліотеки
                </button>
            </div>
        );
    }

    const pdfUrl = `http://localhost:5000${book.filePath}`;

    return (
        <div className="pdf-reader-container">
            <div className="pdf-reader-header">
                <button className="btn btn-secondary" onClick={() => navigate(-1)}>
                    ← Назад
                </button>
                <h2>{book.title}</h2>
                <p>{book.author}</p>
            </div>

            <div className="pdf-controls">
                <button
                    className="btn btn-outline"
                    onClick={() => changePage(pageNumber - 1)}
                    disabled={pageNumber <= 1}
                >
                    ← Попередня
                </button>
                <span>
          Сторінка {pageNumber} з {numPages || "?"}
        </span>
                <button
                    className="btn btn-outline"
                    onClick={() => changePage(pageNumber + 1)}
                    disabled={pageNumber >= numPages}
                >
                    Наступна →
                </button>
            </div>

            <div className="pdf-viewer">
                <Document file={pdfUrl} onLoadSuccess={onDocumentLoadSuccess} loading="Завантаження PDF...">
                    <Page pageNumber={pageNumber} width={Math.min(window.innerWidth - 100, 800)} />
                </Document>
            </div>
        </div>
    );
}

export default PdfReader;