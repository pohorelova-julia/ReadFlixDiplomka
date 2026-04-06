import { useState } from "react";
import { apiFetch } from "../services/api";

function AddBookModal({ close, refresh }) {
    const [form, setForm] = useState({ title: "", author: "", pages: "" });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    async function searchGoogleBooks(title, author) {
        const query = `${title} ${author}`.trim();
        if (!query) return null;
        try {
            const response = await fetch(
                `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=1`
            );
            const data = await response.json();
            if (data.items && data.items.length > 0) {
                const book = data.items[0];
                const volumeInfo = book.volumeInfo;
                return {
                    googleBooksId: book.id,
                    cover: volumeInfo.imageLinks?.thumbnail || "",
                    pages: volumeInfo.pageCount || 0,
                };
            }
        } catch (err) {
            console.error("Google Books search failed:", err);
        }
        return null;
    }

    async function submit() {
        if (!form.title || !form.author) {
            setError("Назва та автор обов'язкові");
            return;
        }
        setLoading(true);
        setError("");
        const googleData = await searchGoogleBooks(form.title, form.author);
        const bookData = {
            title: form.title,
            author: form.author,
            pages: googleData?.pages || Number(form.pages) || 0,
            cover: googleData?.cover || "",
            googleBooksId: googleData?.googleBooksId || null,
            type: "paper",
        };
        try {
            await apiFetch("/library", { method: "POST", body: JSON.stringify(bookData) });
            refresh();
            close();
        } catch (err) {
            setError("Не вдалося додати книгу. Спробуйте ще раз.");
            console.error(err);
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="modal">
            <h3>Додати книгу</h3>
            {error && <p className="error" style={{ color: "red" }}>{error}</p>}
            <input placeholder="Назва книги" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} disabled={loading} />
            <input placeholder="Автор" value={form.author} onChange={e => setForm({ ...form, author: e.target.value })} disabled={loading} />
            <input placeholder="Кількість сторінок (опціонально)" type="number" value={form.pages} onChange={e => setForm({ ...form, pages: e.target.value })} disabled={loading} />
            <div className="modal-buttons">
                <button className="btn btn-primary" onClick={submit} disabled={loading}>
                    {loading ? "Пошук та додавання..." : "Додати"}
                </button>
                <button className="btn btn-outline" onClick={close} disabled={loading}>Скасувати</button>
            </div>
            <small style={{ display: "block", marginTop: "0.5rem", color: "#666" }}>
                * Якщо книга знайдеться в Google Books, обкладинка та ID додадуться автоматично.
            </small>
        </div>
    );
}

export default AddBookModal;