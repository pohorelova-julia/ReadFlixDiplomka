// frontend/src/pages/Reader.jsx
import { useEffect, useState, useCallback } from "react";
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
  const [maxPageReached, setMaxPageReached] = useState(1);

  // Поле вводу для швидкого переходу
  const [inputPage, setInputPage] = useState(currentPage);

  // Налаштування читання
  const [theme, setTheme] = useState(() => localStorage.getItem("readerTheme") || "light");
  const [fontSize, setFontSize] = useState(() => parseInt(localStorage.getItem("readerFontSize"), 10) || 18);

  // Розбиття тексту на сторінки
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

  // Завантаження книги та тексту + кешування в localStorage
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

        const cachedContent = localStorage.getItem(`book_content_${id}`);
        if (cachedContent) {
          processContent(cachedContent);
        } else {
          const contentData = await apiFetch(`/books/${id}/content`);
          const fullText = contentData.content;
          try {
            localStorage.setItem(`book_content_${id}`, fullText);
          } catch (e) {
            console.warn("Текст завеликий для localStorage");
          }
          processContent(fullText);
        }
      } catch (err) {
        console.error(err);
        setError(err.message || "Не вдалося завантажити книгу");
        setLoading(false);
      }
    }

    function processContent(fullText) {
      setContent(fullText);
      const pgs = splitIntoPages(fullText);
      setPages(pgs);
      setTotalPages(pgs.length);

      const savedMax = parseInt(localStorage.getItem(`reading_max_page_${id}`), 10);
      const savedCurrent = parseInt(localStorage.getItem(`reading_current_page_${id}`), 10);
      const initialMax = savedMax > 0 ? savedMax : 1;
      const initialCurrent = savedCurrent > 0 && savedCurrent <= pgs.length ? savedCurrent : 1;
      setMaxPageReached(initialMax);
      setCurrentPage(initialCurrent);
      setInputPage(initialCurrent); // синхронізуємо поле вводу

      localStorage.setItem(`reading_total_pages_${id}`, pgs.length.toString());
      setLoading(false);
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

  // Збереження прогресу
  const saveProgress = useCallback(async (newMaxPage) => {
    if (!user || !book || !totalPages) return;
    try {
      await apiFetch("/progress", {
        method: "POST",
        body: JSON.stringify({
          bookId: id,
          pagesRead: newMaxPage,
          totalMinutes: 0,
        }),
      });
      localStorage.setItem(`reading_max_page_${id}`, newMaxPage.toString());
      localStorage.setItem(`reading_current_page_${id}`, currentPage.toString());
      localStorage.setItem(`reading_total_pages_${id}`, totalPages.toString());
    } catch (err) {
      console.error("Помилка збереження", err);
    }
  }, [user, book, id, totalPages, currentPage]);

  const goToPage = useCallback((page) => {
    const newPage = Math.min(Math.max(page, 1), totalPages);
    setCurrentPage(newPage);
    if (newPage > maxPageReached) {
      const newMax = newPage;
      setMaxPageReached(newMax);
      saveProgress(newMax);
    } else {
      localStorage.setItem(`reading_current_page_${id}`, newPage.toString());
    }
  }, [totalPages, maxPageReached, saveProgress, id]);

  // Клавіатурні стрілки
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "ArrowLeft") goToPage(currentPage - 1);
      else if (e.key === "ArrowRight") goToPage(currentPage + 1);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentPage, goToPage]);

  // Синхронізація поля вводу з поточною сторінкою
  useEffect(() => {
    setInputPage(currentPage);
  }, [currentPage]);

  // Функції для поля швидкого переходу
  const handlePageInputChange = (e) => {
    const val = e.target.value;
    if (val === "") {
      setInputPage("");
      return;
    }
    const num = parseInt(val, 10);
    if (!isNaN(num)) {
      setInputPage(num);
    }
  };

  const handlePageKeyDown = (e) => {
    if (e.key === "Enter") {
      e.target.blur(); // викличе onBlur
    }
  };

  const handlePageBlur = () => {
    if (inputPage === "" || inputPage < 1) {
      setInputPage(currentPage);
      return;
    }
    let page = parseInt(inputPage, 10);
    if (isNaN(page)) page = currentPage;
    page = Math.min(Math.max(page, 1), totalPages);
    setInputPage(page);
    goToPage(page);
  };

  // Збереження теми та шрифту
  useEffect(() => {
    localStorage.setItem("readerTheme", theme);
  }, [theme]);
  useEffect(() => {
    localStorage.setItem("readerFontSize", fontSize);
  }, [fontSize]);

  if (loading) {
    return (
        <div className="reader-container" style={{ textAlign: "center", paddingTop: "3rem" }}>
          <div className="loader"></div>
          <p style={{ marginTop: "1rem" }}>Завантаження книги...</p>
        </div>
    );
  }
  if (error) return <div className="reader-container error">{error}</div>;
  if (!book) return <div className="reader-container">Книгу не знайдено.</div>;
  if (!content) return <div className="reader-container">Ця книга не має тексту для онлайн‑читання.</div>;

  const currentText = pages[currentPage - 1] || "";
  const percent = Math.round((maxPageReached / totalPages) * 100);

  return (
      <div className={`reader-page ${theme === "dark" ? "reader-theme-dark" : "reader-theme-light"}`}>
        {/* Верхня панель управління */}
        <div className="reader-toolbar">
          <button className="btn btn-secondary" onClick={() => navigate(`/book/${id}`)}>
            ← Назад до книги
          </button>

          <div className="reader-toolbar-center">
            <div className="page-navigation">
              <button
                  className="btn btn-outline"
                  onClick={() => goToPage(currentPage - 1)}
                  disabled={currentPage <= 1}
              >
                ←
              </button>

              <div className="page-jump">
                <input
                    type="number"
                    className="page-input"
                    min={1}
                    max={totalPages}
                    value={inputPage}
                    onChange={handlePageInputChange}
                    onKeyDown={handlePageKeyDown}
                    onBlur={handlePageBlur}
                    aria-label="Номер сторінки"
                />
                <span className="page-total">/ {totalPages}</span>
              </div>

              <button
                  className="btn btn-outline"
                  onClick={() => goToPage(currentPage + 1)}
                  disabled={currentPage >= totalPages}
              >
                →
              </button>
            </div>

            {/* Прогрес-бар */}
            <div className="progress-bar-wrapper" style={{ width: "200px" }}>
              <div className="progress-bar-bg">
                <div className="progress-bar-fill" style={{ width: `${percent}%` }} />
              </div>
              <span className="progress-label">{percent}%</span>
            </div>
          </div>

          <div className="reader-toolbar-right">
            {/* Тема */}
            <button
                className="btn btn-outline btn-sm"
                onClick={() => setTheme(theme === "light" ? "dark" : "light")}
                title="Змінити тему"
            >
              {theme === "light" ? "🌙 Темна" : "☀️ Світла"}
            </button>

            {/* Розмір шрифту */}
            <div className="font-size-control">
              <button className="btn btn-outline btn-sm" onClick={() => setFontSize(Math.max(14, fontSize - 2))}>A-</button>
              <span className="font-size-label">{fontSize}px</span>
              <button className="btn btn-outline btn-sm" onClick={() => setFontSize(Math.min(28, fontSize + 2))}>A+</button>
            </div>
          </div>
        </div>

        {/* Основний контент */}
        <div className="reader-layout">
          <div
              className="reader-viewer-text"
              style={{
                fontSize: `${fontSize}px`,
              }}
          >
            <div className="page-content">{currentText}</div>
          </div>
          <NotesPanel notes={notes} addNote={addNote} onDelete={deleteNote} />
        </div>
      </div>
  );
}

export default Reader;