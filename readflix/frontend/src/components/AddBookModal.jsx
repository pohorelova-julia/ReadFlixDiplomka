// frontend/src/components/AddBookModal.jsx
import { useState } from "react";

function AddBookModal({ close, refresh }) {
    const [title, setTitle] = useState("");
    const [author, setAuthor] = useState("");
    const [pages, setPages] = useState("");
    const [file, setFile] = useState(null);
    const [coverFile, setCoverFile] = useState(null);
    const [coverPreview, setCoverPreview] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleFileChange = (e) => {
        const selected = e.target.files[0];
        if (selected && selected.type === "application/pdf") {
            setFile(selected);
            setError("");
        } else {
            setFile(null);
            setError("Будь ласка, оберіть PDF файл");
        }
    };

    const handleCoverChange = (e) => {
        const selected = e.target.files[0];
        if (selected && selected.type.startsWith("image/")) {
            setCoverFile(selected);
            setCoverPreview(URL.createObjectURL(selected));
            setError("");
        } else {
            setCoverFile(null);
            setCoverPreview(null);
            if (e.target.files.length) setError("Оберіть зображення (jpg, png, webp)");
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!title.trim()) {
            setError("Назва книги обов'язкова");
            return;
        }
        if (!author.trim()) {
            setError("Автор обов'язковий");
            return;
        }
        if (!file) {
            setError("Виберіть PDF файл");
            return;
        }

        setLoading(true);
        setError("");

        const formData = new FormData();
        formData.append("title", title);
        formData.append("author", author);
        formData.append("pages", pages);
        formData.append("file", file);
        if (coverFile) formData.append("cover", coverFile);

        try {
            const token = localStorage.getItem("token");
            const response = await fetch("http://localhost:5000/api/uploads/upload-pdf", {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                },
                body: formData,
            });

            if (!response.ok) {
                const errData = await response.json();
                throw new Error(errData.message || "Помилка завантаження");
            }

            const newBook = await response.json();
            alert(`Книгу "${newBook.title}" додано до бібліотеки!`);
            refresh();
            close();
        } catch (err) {
            console.error(err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="modal-overlay" onClick={close}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <h2>Додати власну книгу (PDF)</h2>
                <form onSubmit={handleSubmit}>
                    <label>
                        Назва книги *
                        <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} required />
                    </label>

                    <label>
                        Автор *
                        <input type="text" value={author} onChange={(e) => setAuthor(e.target.value)} required />
                    </label>

                    <label>
                        Кількість сторінок
                        <input type="number" value={pages} onChange={(e) => setPages(e.target.value)} min="0" />
                    </label>

                    <label>
                        Обкладинка (зображення, необов'язково)
                        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleCoverChange} />
                        {coverPreview && (
                            <div style={{ marginTop: "8px" }}>
                                <img src={coverPreview} alt="Preview" style={{ maxWidth: "100%", maxHeight: "120px", borderRadius: "6px" }} />
                            </div>
                        )}
                    </label>

                    <label>
                        PDF файл *
                        <input type="file" accept="application/pdf" onChange={handleFileChange} required />
                    </label>

                    {error && <p className="error-message">{error}</p>}

                    <div className="modal-buttons">
                        <button type="button" className="btn btn-outline" onClick={close}>
                            Скасувати
                        </button>
                        <button type="submit" className="btn btn-primary" disabled={loading}>
                            {loading ? "Завантаження..." : "Додати"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default AddBookModal;