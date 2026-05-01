// frontend/src/pages/Reader.jsx
import { useEffect, useState, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { apiFetch } from "../services/api";
import NotesPanel from "../components/NotesPanel";
import { useAuth } from "../context/AuthContext";

function Reader() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const contentRef = useRef(null); // більше не потрібен для скролу, можна прибрати

  const [book, setBook] = useState(null);
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notes, setNotes] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [pages, setPages] = useState([]);

  // Допоміжна функція: розбиває текст на сторінки
  const splitIntoPages = useCallback((text, charsPerPage = 3200) => {
    if (!text) return [""];
    const result = [];
    let start = 0;
    while (start < text.length) {
      let end = start + charsPerPage;
      if (end >= text.length) {
        result.push(text.slice(start));
        break;
      }
      // Шукаємо найближчий пробіл або перенос рядка перед кінцем, щоб не обривати слова
      let splitPos = end;
      while (splitPos > start && text[splitPos] !== ' ' && text[splitPos] !== '\n') {
        splitPos--;
      }
      if (splitPos === start) {
        // Не знайшли пробілу, обрізаємо по жорсткій межі
        splitPos = end;
      }
      result.push(text.slice(start, splitPos));
      start = splitPos;
      // Пропускаємо пробіл/перенос, якщо він є
      if (text[start] === ' ' || text[start] === '\n') start++;
    }
    return result;
  }, []);

  useEffect(() => {
    async function loadBookAndContent() {
      if (!user) {
        alert("Увійдіть, будь ласка");
        navigate("/login");
        return;
      }
      try {
        const bookData = await apiFetch(`/books/${id}`);
        setBook(bookData);
        const contentData = await apiFetch(`/books/${id}/content`);
        const fullText = contentData.content;
        setContent(fullText);
        // Розбиваємо на сторінки
        const pgs = splitIntoPages(fullText);
        setPages(pgs);
        setTotalPages(pgs.length);
        // Відновлюємо збережену сторінку
        const savedPage = localStorage.getItem(`reading_progress_page_${id}`);
        const initialPage = savedPage ? parseInt(savedPage, 10) : 1;
        setCurrentPage(Math.min(initialPage, pgs.length));
      } catch (err) {
        console.error(err);
        setError(err.message || "Не вдалося завантажити книгу");
      } finally {
        setLoading(false);
      }
    }
    loadBookAndContent();
  }, [id, user, navigate, splitIntoPages]);

  // Завантаження нотаток
  useEffect(() => {
    if (user && id) loadNotes();
  }, [id, user]);

  async function loadNotes() {
    try {
      const data = await apiFetch(`/notes/${id}`);
      setNotes(data);
    } catch (error) {
      console.error("Помилка завантаження нотаток", error);
    }
  }

  async function addNote(text) {
    if (!text.trim()) return;
    try {
      // Позиція нотатки – номер поточної сторінки
      const note = await apiFetch("/notes", {
        method: "POST",
        body: JSON.stringify({ bookId: id, text, location: `Сторінка ${currentPage}` }),
      });
      setNotes((prev) => [note, ...prev]);
    } catch (error) {
      console.error(error);
      alert("Не вдалося додати нотатку");
    }
  }

  async function deleteNote(noteId) {
    try {
      await apiFetch(`/notes/${noteId}`, { method: "DELETE" });
      setNotes((prev) => prev.filter((n) => n.id !== noteId));
    } catch (error) {
      console.error(error);
    }
  }

  // Збереження прогресу (відсоток на основі поточної сторінки)
  const saveProgress = useCallback(async (page) => {
    if (!user || !book || !totalPages) return;
    const percent = Math.round((page / totalPages) * 100);
    try {
      await apiFetch("/progress", {
        method: "POST",
        body: JSON.stringify({ bookId: id, pagesRead: percent, totalMinutes: 0 }),
      });
      // Зберігаємо номер сторінки в localStorage для відновлення
      localStorage.setItem(`reading_progress_page_${id}`, page.toString());
    } catch (err) {
      console.error("Помилка збереження прогресу", err);
    }
  }, [user, book, id, totalPages]);

  // Збереження при зміні сторінки
  useEffect(() => {
    if (currentPage >= 1 && totalPages > 0) {
      saveProgress(currentPage);
    }
  }, [currentPage, totalPages, saveProgress]);

  // Навігація по сторінках
  const goToPage = (page) => {
    const newPage = Math.min(Math.max(page, 1), totalPages);
    setCurrentPage(newPage);
  };

  // Клавіатурна навігація
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "ArrowLeft") {
        goToPage(currentPage - 1);
      } else if (e.key === "ArrowRight") {
        goToPage(currentPage + 1);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentPage, totalPages]);

  if (loading) return <div className="reader-container">Завантаження книги...</div>;
  if (error) return <div className="reader-container error">{error}</div>;
  if (!book) return <div className="reader-container">Книгу не знайдено.</div>;
  if (!content) return <div className="reader-container">Ця книга не має тексту для онлайн‑читання. Спробуйте інше видання.</div>;

  const currentText = pages[currentPage - 1] || "";

  return (
      <div className="reader-page">
        <div className="reader-toolbar">
          <div className="reader-actions">
            <button className="btn btn-secondary" onClick={() => navigate(`/book/${id}`)}>← Назад до книги</button>
          </div>
          <div className="page-navigation">
            <button
                className="btn btn-outline"
                onClick={() => goToPage(currentPage - 1)}
                disabled={currentPage <= 1}
            >
              ← Попередня
            </button>
            <span className="page-indicator">
              Сторінка {currentPage} з {totalPages}
            </span>
            <button
                className="btn btn-outline"
                onClick={() => goToPage(currentPage + 1)}
                disabled={currentPage >= totalPages}
            >
              Наступна →
            </button>
          </div>
          <p className="muted">Прогрес: {Math.round((currentPage / totalPages) * 100)}%</p>
        </div>
        <div className="reader-layout">
          <div
              className="reader-viewer-text"
              style={{
                height: "80vh",
                overflowY: "auto",
                padding: "2rem",
                background: "#fef9e6",
                color: "#2c2c2c",
                fontFamily: "Georgia, serif",
                fontSize: "1.2rem",
                lineHeight: "1.7",
                borderRadius: "12px",
                whiteSpace: "pre-wrap",
                wordBreak: "break-word"
              }}
          >
            {currentText}
          </div>
          <NotesPanel notes={notes} addNote={addNote} onDelete={deleteNote} />
        </div>
      </div>
  );
}

export default Reader;