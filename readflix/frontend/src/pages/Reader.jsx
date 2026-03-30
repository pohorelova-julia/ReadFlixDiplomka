import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import ePub from "epubjs";
import { apiFetch } from "../services/api";
import NotesPanel from "../components/NotesPanel";
import { useAuth } from "../context/AuthContext";

function Reader() {
  const { id } = useParams();
  const { user } = useAuth();
  const viewerRef = useRef(null);
  const renditionRef = useRef(null);

  const [notes, setNotes] = useState([]);
  const [format, setFormat] = useState("epub");
  const [progressPercent, setProgressPercent] = useState(0);

  useEffect(() => {
    initReader();
  }, [format]);

  useEffect(() => {
    if (user) {
      loadNotes();
    }
  }, [id, user]);

  async function loadNotes() {
    try {
      const data = await apiFetch(`/notes/${id}`);
      setNotes(data);
    } catch (error) {
      console.error(error);
    }
  }

  function initReader() {
    if (!viewerRef.current) return;

    viewerRef.current.innerHTML = "";

    if (format === "epub") {
      const book = ePub("/demo.epub");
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

        if (user) {
          try {
            await apiFetch("/progress", {
              method: "POST",
              body: JSON.stringify({
                bookId: id,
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
    } else {
      viewerRef.current.innerHTML = `
        <iframe
          src="/demo.pdf"
          style="width:100%;height:100%;border:none;border-radius:10px;"
          title="PDF Reader"
        ></iframe>
      `;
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
      await apiFetch(`/notes/${noteId}`, {
        method: "DELETE"
      });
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

  return (
    <div className="reader-page">
      <div className="reader-toolbar">
        <div className="reader-actions">
          <button className="btn btn-secondary" onClick={() => setFormat("epub")}>
            EPUB
          </button>

          <button className="btn btn-secondary" onClick={() => setFormat("pdf")}>
            PDF
          </button>

          {format === "epub" && (
            <>
              <button className="btn btn-secondary" onClick={prevPage}>
                ← Назад
              </button>
              <button className="btn btn-primary" onClick={nextPage}>
                Далі →
              </button>
            </>
          )}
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