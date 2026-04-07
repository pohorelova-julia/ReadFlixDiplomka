// frontend/src/pages/Home.jsx (з колбеком для оновлення)
import { useEffect, useState } from "react";
import HeroBanner from "../components/HeroBanner";
import BookRow from "../components/BookRow";

function Home() {
    const [ukrainianBooks, setUkrainianBooks] = useState([]);
    const [searchResults, setSearchResults] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [loading, setLoading] = useState(true);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0); // для оновлення списку

    useEffect(() => {
        const token = localStorage.getItem("token");
        setIsAuthenticated(!!token);
        loadUkrainianBooks();
    }, [refreshKey]);

    async function loadUkrainianBooks() {
        setLoading(true);
        try {
            const res = await fetch("http://localhost:5000/api/books/ukrainian?q=художня література");
            const data = await res.json();
            setUkrainianBooks(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error(err);
            setUkrainianBooks([]);
        } finally {
            setLoading(false);
        }
    }

    async function handleSearch(e) {
        e.preventDefault();
        if (!searchTerm.trim()) return;
        setLoading(true);
        try {
            const res = await fetch(`http://localhost:5000/api/books/search?q=${encodeURIComponent(searchTerm)}`);
            const data = await res.json();
            setSearchResults(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error(err);
            setSearchResults([]);
        } finally {
            setLoading(false);
        }
    }

    // Функція, яка буде викликатися після додавання книги
    const handleBookAdded = (bookId) => {
        // Наприклад, просто оновимо головну сторінку
        setRefreshKey(prev => prev + 1);
    };

    return (
        <div className="page">
            <HeroBanner isAuthenticated={isAuthenticated} />

            <section className="search-section">
                <form className="search-box" onSubmit={handleSearch}>
                    <input
                        type="text"
                        placeholder="Знайти українську книгу, автора або жанр..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    <button className="btn btn-primary" type="submit">
                        Шукати
                    </button>
                </form>
            </section>

            {searchResults.length > 0 && (
                <BookRow title="Результати пошуку" books={searchResults} onAdd={handleBookAdded} />
            )}

            {loading ? (
                <p className="loading">Завантаження українських книг...</p>
            ) : (
                <BookRow title="Популярні українські книги" books={ukrainianBooks} onAdd={handleBookAdded} />
            )}
        </div>
    );
}

export default Home;