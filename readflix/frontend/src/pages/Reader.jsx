// frontend/src/pages/Reader.jsx
import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { apiFetch } from "../services/api";
import NotesPanel from "../components/NotesPanel";
import { useAuth } from "../context/AuthContext";

function Reader() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const contentRef = useRef(null);

  const [book, setBook] = useState(null);
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notes, setNotes] = useState([]);
  const [progressPercent, setProgressPercent] = useState(0);
  const [savingProgress, setSavingProgress] = useState(false);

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
        setContent(contentData.content);
      } catch (err) {
        console.error(err);
        setError(err.message || "Не вдалося завантажити книгу");
      } finally {
        setLoading(false);
      }
    }
    loadBookAndContent();
  }, [id, user, navigate]);

  useEffect(() => {
    if (user && id) loadNotes();
  }, [id, user]);

  useEffect(() => {
    if (!loading && contentRef.current && book) {
      const savedPercent = localStorage.getItem(`reading_progress_${id}`);
      if (savedPercent) {
        const percent = parseFloat(savedPercent);
        const scrollHeight = contentRef.current.scrollHeight - contentRef.current.clientHeight;
        contentRef.current.scrollTop = (percent / 100) * scrollHeight;
        setProgressPercent(percent);
      }
    }
  }, [loading, id, book]);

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
        body: JSON.stringify({ bookId: id, text, location: `${progressPercent}%` }),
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

  const handleScroll = async () => {
    if (!contentRef.current || savingProgress) return;
    const element = contentRef.current;
    const scrollTop = element.scrollTop;
    const scrollHeight = element.scrollHeight - element.clientHeight;
    const percent = scrollHeight > 0 ? (scrollTop / scrollHeight) * 100 : 0;
    setProgressPercent(Math.round(percent));
    localStorage.setItem(`reading_progress_${id}`, percent.toString());

    if (user && book) {
      setSavingProgress(true);
      try {
        await apiFetch("/progress", {
          method: "POST",
          body: JSON.stringify({ bookId: id, pagesRead: Math.round(percent), totalMinutes: 0 }),
        });
      } catch (err) {
        console.error("Помилка збереження прогресу", err);
      } finally {
        setSavingProgress(false);
      }
    }
  };

  useEffect(() => {
    const ref = contentRef.current;
    if (!ref) return;
    let timeout;
    const debouncedScroll = () => {
      clearTimeout(timeout);
      timeout = setTimeout(handleScroll, 1000);
    };
    ref.addEventListener("scroll", debouncedScroll);
    return () => {
      ref.removeEventListener("scroll", debouncedScroll);
      clearTimeout(timeout);
    };
  }, [user, book, id, savingProgress]);

  if (loading) return <div className="reader-container">Завантаження книги...</div>;
  if (error) return <div className="reader-container error">{error}</div>;
  if (!book) return <div className="reader-container">Книгу не знайдено.</div>;
  // Виправлення 4: повідомлення при відсутності тексту
  if (!content) return <div className="reader-container">Ця книга не має тексту для онлайн‑читання. Спробуйте інше видання.</div>;

  return (
      <div className="reader-page">
        <div className="reader-toolbar">
          <div className="reader-actions">
            <button className="btn btn-secondary" onClick={() => navigate(`/book/${id}`)}>← Назад до книги</button>
          </div>
          <p className="muted">Прогрес: {progressPercent}%</p>
        </div>
        <div className="reader-layout">
          <div
              ref={contentRef}
              className="reader-viewer-text"
              style={{ height: "80vh", overflowY: "auto", padding: "1rem", background: "#fef9e6", color: "#2c2c2c", fontFamily: "Georgia, serif", fontSize: "1.2rem", lineHeight: "1.7", borderRadius: "12px" }}
          >
            <pre className="book-text" style={{ whiteSpace: "pre-wrap", fontFamily: "inherit" }}>{content}</pre>
          </div>
          <NotesPanel notes={notes} addNote={addNote} onDelete={deleteNote} />
        </div>
      </div>
  );
}

export default Reader;