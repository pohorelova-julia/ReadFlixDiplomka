// frontend/src/pages/Reader.jsx
import { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import ePub from "epubjs";
import { apiFetch } from "../services/api";
import NotesPanel from "../components/NotesPanel";
import { useAuth } from "../context/AuthContext";

function Reader() {
  const { id } = useParams(); // це googleBooksId
  const navigate = useNavigate();
  const { user } = useAuth();
  const viewerRef = useRef(null);
  const renditionRef = useRef(null);

  const [notes, setNotes] = useState([]);
  const [progressPercent, setProgressPercent] = useState(0);
  const [epubUrl, setEpubUrl] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bookInfo, setBookInfo] = useState(null);

  useEffect(() => {
    async function fetchBookInfo() {
      try {
        const libraryBooks = await apiFetch("/library");
        const book = libraryBooks.find(b => b.googleBooksId === id);
        if (book) {
          setBookInfo(book);
          if (book.filePath) {
            setEpubUrl(`http://localhost:5000${book.filePath}`);
          } else {
            console.warn("Немає файлу для цієї книги");
          }
        } else {
          alert("Книгу не знайдено у вашій бібліотеці");
          navigate("/library");
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    if (user) {
      fetchBookInfo();
    } else {
      alert("Увійдіть, будь ласка");
      navigate("/login");
    }
  }, [id, user, navigate]);

  useEffect(() => {
    if (epubUrl) {
      initReader();
    }
  }, [epubUrl]);

  useEffect(() => {
    if (user && bookInfo) {
      loadNotes();
    }
  }, [bookInfo, user]);

  async function loadNotes() {
    try {
      const data = await apiFetch(`/notes/${bookInfo.googleBooksId}`);
      setNotes(data);
    } catch (error) {
      console.error(error);
    }
  }

  function initReader() {
    if (!viewerRef.current || !epubUrl) return;
    viewerRef.current.innerHTML = "";

    const book = ePub(epubUrl);
    const rendition = book.renderTo(viewerRef.current, {
      width: "100%",
      height: "100%"
    });

    rendition.display();
    renditionRef.current = rendition;

    rendition.on("relocated", async (location) => {
      const percentage = location?.start?.percentage
          ? Math.round(location.start.percentage * 100)
          : 0;
      setProgressPercent(percentage);

      if (user && bookInfo) {
        try {
          await apiFetch("/progress", {
            method: "POST",
            body: JSON.stringify({
              bookId: bookInfo.googleBooksId,
              progressPercent: percentage,
              currentPage: percentage,
              minutesRead: 10,
              format: "epub"
            })
          });
        } catch (error) {
          console.error(error);
        }
      }
    });
  }

  async function addNote(text) {
    if (!text.trim()) return;
    try {
      const note = await apiFetch("/notes", {
        method: "POST",
        body: JSON.stringify({
          bookId: bookInfo.googleBooksId,
          text,
          location: `${progressPercent}%`
        })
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

  function prevPage() {
    renditionRef.current?.prev();
  }

  function nextPage() {
    renditionRef.current?.next();
  }

  if (loading) {
    return <div className="page"><p>Завантаження...</p></div>;
  }

  if (!epubUrl) {
    return (
        <div className="page">
          <p>Для цієї книги ще немає завантаженого EPUB-файлу. Будь ласка, завантажте його через адмін-панель та прив'яжіть до книги.</p>
        </div>
    );
  }

  return (
      <div className="reader-page">
        <div className="reader-toolbar">
          <div className="reader-actions">
            <button className="btn btn-secondary" onClick={prevPage}>← Назад</button>
            <button className="btn btn-primary" onClick={nextPage}>Далі →</button>
          </div>
          <p className="muted">Прогрес: {progressPercent}%</p>
        </div>
        <div className="reader-layout">
          <div ref={viewerRef} className="reader-viewer" />
          <NotesPanel notes={notes} addNote={addNote} onDelete={deleteNote} />
        </div>
      </div>
  );
}

export default Reader;