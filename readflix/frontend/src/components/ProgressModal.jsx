// frontend/src/components/ProgressModal.jsx
import { useState } from "react";
import { apiFetch } from "../services/api";

function ProgressModal({ book, onClose, onSave }) {
    const [pagesInput, setPagesInput] = useState(book.pagesRead || 0);
    const [minutesInput, setMinutesInput] = useState(book.totalMinutes || 0);
    const [saving, setSaving] = useState(false);
    const totalPages = book.pages || 0;

    const handleSave = async () => {
        let newPages = parseInt(pagesInput, 10);
        let newMinutes = parseInt(minutesInput, 10);
        if (isNaN(newPages)) newPages = 0;
        if (isNaN(newMinutes)) newMinutes = 0;

        if (totalPages && newPages > totalPages) newPages = totalPages;
        if (newPages < 0) newPages = 0;
        if (newMinutes < 0) newMinutes = 0;

        setSaving(true);
        const bookId = book.googleBooksId || book.id;
        try {
            await apiFetch("/progress", {
                method: "POST",
                body: JSON.stringify({
                    bookId,
                    pagesRead: newPages,
                    totalMinutes: newMinutes,
                }),
            });
            onSave(book.id, newPages, newMinutes);
            onClose();
        } catch (err) {
            console.error("Помилка збереження прогресу", err);
            alert("Не вдалося зберегти прогрес");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <h2>Ваш прогрес: {book.title}</h2>
                <div className="progress-form">
                    <label>
                        Прочитано сторінок:
                        <input
                            type="number"
                            min="0"
                            max={totalPages || undefined}
                            value={pagesInput}
                            onChange={(e) => setPagesInput(e.target.value)}
                        />
                        {totalPages > 0 && <span> / {totalPages}</span>}
                    </label>
                    <label>
                        Витрачено часу (хвилини):
                        <input
                            type="number"
                            min="0"
                            value={minutesInput}
                            onChange={(e) => setMinutesInput(e.target.value)}
                        />
                    </label>
                    <div className="modal-buttons">
                        <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                            {saving ? "Збереження..." : "Зберегти"}
                        </button>
                        <button className="btn btn-outline" onClick={onClose}>
                            Скасувати
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default ProgressModal;