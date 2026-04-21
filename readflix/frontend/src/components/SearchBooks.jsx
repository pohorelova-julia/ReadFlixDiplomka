import { useState } from "react";
import { apiFetch } from "../services/api";
import BookCard from "./BookCard";

export default function SearchBooks() {
    const [query, setQuery] = useState("");
    const [books, setBooks] = useState([]);
    const [loading, setLoading] = useState(false);

    const handleSearch = async () => {
        if (!query.trim()) return;
        setLoading(true);
        try {
            const data = await apiFetch(`/books/search?q=${encodeURIComponent(query)}`);
            setBooks(data);
        } catch (err) {
            console.error(err);
            alert("Не вдалося знайти книги");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="search-books">
            <div className="search-bar">
                <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Назва книги або автор..." onKeyPress={(e) => e.key === "Enter" && handleSearch()} />
                <button onClick={handleSearch}>Шукати</button>
            </div>
            {loading && <p>Завантаження...</p>}
            <div className="search-results-grid">
                {books.map((book) => (
                    <BookCard key={book.id} book={book} />
                ))}
            </div>
        </div>
    );
}