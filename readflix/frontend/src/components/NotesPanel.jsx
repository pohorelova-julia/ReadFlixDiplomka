import { useState } from "react";

function NotesPanel({ notes, addNote, onDelete }) {
  const [text, setText] = useState("");

  function handleAdd() {
    if (!text.trim()) return;
    addNote(text);
    setText("");
  }

  return (
    <div className="notes-panel">
      <h3>Нотатки</h3>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Напиши свою нотатку..."
      />

      <button className="btn btn-primary" onClick={handleAdd}>
        Додати нотатку
      </button>

      <div className="notes-list">
        {notes.map((n) => (
          <div key={n.id} className="note-card">
            <p>{n.text}</p>
            {n.location && <small>{n.location}</small>}
            {onDelete && (
              <button
                className="btn btn-danger small"
                onClick={() => onDelete(n.id)}
              >
                Видалити
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default NotesPanel;