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

  const [book, setBook] = useState(null);
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notes, setNotes] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [pages, setPages] = useState([]);
  const [maxPageReached, setMaxPageReached] = useState(1); // реально прочитано сторінок

  // Розбиття тексту на сторінки (≈ 3200 символів)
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
      let splitPos = end;
      while (splitPos > start && text[splitPos] !== ' ' && text[splitPos] !== '\n') {
        splitPos--;
      }
      if (splitPos === start) splitPos = end;
      result.push(text.slice(start, splitPos));
      start = splitPos;
      if (text[start] === ' ' || text[start] === '\n') start++;
    }
    return result;
  }, []);

  // Завантаження книги та контенту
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

        const pgs = splitIntoPages(fullText);
        setPages(pgs);
        setTotalPages(pgs.length);

        // Відновлення збереженої позиції
        const savedMaxPage = parseInt(localStorage.getItem(`reading_max_page_${id}`), 10);
        const savedCurrentPage = parseInt(localStorage.getItem(`reading_current_page_${id}`), 10);
        const initialMax = savedMaxPage > 0 ? savedMaxPage : 1;
        const initialCurrent = savedCurrentPage > 0 && savedCurrentPage <= pgs.length ? savedCurrentPage : 1;
        setMaxPageReached(initialMax);
        setCurrentPage(initialCurrent);

        // Зберігаємо загальну кількість сторінок для BookPage
        localStorage.setItem(`reading_total_pages_${id}`, pgs.length.toString());
      } catch (err) {
        console.error(err);
        setError(err.message || "Не вдалося завантажити книгу");
      } finally {
        setLoading(false);
      }
    }
    loadBookAndContent();
  }, [id, user, navigate, splitIntoPages]);

  // Нотатки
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
      const note = await apiFetch("/notes", {
        method: "POST",
        body: JSON.stringify({
          bookId: id,
          text,
          location: `Сторінка ${currentPage} з ${totalPages}`,
        }),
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

  // Збереження прогресу: відправляємо максимальну досягнуту сторінку
  const saveProgress = useCallback(async (newMaxPage) => {
    if (!user || !book || !totalPages) return;
    try {
      await apiFetch("/progress", {
        method: "POST",
        body: JSON.stringify({
          bookId: id,
          pagesRead: newMaxPage, // реальна кількість прочитаних сторінок
          totalMinutes: 0,
        }),
      });
      // Зберігаємо в localStorage для відновлення
      localStorage.setItem(`reading_max_page_${id}`, newMaxPage.toString());
      localStorage.setItem(`reading_current_page_${id}`, currentPage.toString());
      localStorage.setItem(`reading_total_pages_${id}`, totalPages.toString());
    } catch (err) {
      console.error("Помилка збереження прогресу", err);
    }
  }, [user, book, id, totalPages, currentPage]);

  // Навігація
  const goToPage = useCallback((page) => {
    const newPage = Math.min(Math.max(page, 1), totalPages);
    setCurrentPage(newPage);

    // Оновлюємо maxPageReached, якщо перейшли далі
    if (newPage > maxPageReached) {
      const newMax = newPage;
      setMaxPageReached(newMax);
      saveProgress(newMax);
    } else {
      // Зберігаємо поточну позицію, але не змінюємо max
      localStorage.setItem(`reading_current_page_${id}`, newPage.toString());
    }
  }, [totalPages, maxPageReached, saveProgress, id]);

  // Клавіатурна навігація
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "ArrowLeft") goToPage(currentPage - 1);
      else if (e.key === "ArrowRight") goToPage(currentPage + 1);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentPage, goToPage]);

  if (loading) return <div className="reader-container">Завантаження книги...</div>;
  if (error) return <div className="reader-container error">{error}</div>;
  if (!book) return <div className="reader-container">Книгу не знайдено.</div>;
  if (!content) return <div className="reader-container">Ця книга не має тексту для онлайн‑читання. Спробуйте інше видання.</div>;

  const currentText = pages[currentPage - 1] || "";

  return (
      <div className="reader-page">
        <div className="reader-toolbar">
          <div className="reader-actions">
            <button className="btn btn-secondary" onClick={() => navigate(`/book/${id}`)}>
              ← Назад до книги
            </button>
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

          <p className="muted">
            Прочитано: {maxPageReached} / {totalPages} сторінок ({Math.round((maxPageReached / totalPages) * 100)}%)
          </p>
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
                wordBreak: "break-word",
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