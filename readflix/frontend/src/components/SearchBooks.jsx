// src/components/SearchBooks.jsx
import { useState } from "react";

export default function SearchBooks() {
    const [query, setQuery] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSearch = async () => {
        if (!query.trim()) return;
        setLoading(true);
        // Имитация загрузки – реальный поиск отключён
        setTimeout(() => {
            setLoading(false);
            alert("Пошук книг тимчасово недоступний");
        }, 500);
    };

    return (
        <div>
            <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Назва книги або автор"
            />
            <button onClick={handleSearch}>Шукати</button>

            {loading && <p>Завантаження...</p>}

            {/* Результаты поиска скрыты */}
            <p style={{ marginTop: "1rem" }}>Відображення знайдених книг вимкнено.</p>
        </div>
    );
}