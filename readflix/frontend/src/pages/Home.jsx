// frontend/src/pages/Home.jsx
import { useEffect, useState } from "react";
import HeroBanner from "../components/HeroBanner";
import BookRow from "../components/BookRow";
import { apiFetch } from "../services/api";

function Home() {
    const [ukrainianBooks, setUkrainianBooks] = useState([]);
    const [searchResults, setSearchResults] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [loading, setLoading] = useState(true);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);

    // Стани для рекомендацій та категорій
    const [recommendations, setRecommendations] = useState([]);
    const [categoriesData, setCategoriesData] = useState({});
    const [loadingRecs, setLoadingRecs] = useState(false);

    // Перевірка авторизації
    useEffect(() => {
        const token = localStorage.getItem("token");
        setIsAuthenticated(!!token);
    }, []);

    // Завантаження даних при зміні refreshKey або статусу авторизації
    useEffect(() => {
        loadUkrainianBooks();
        if (isAuthenticated) {
            loadRecommendations();
        } else {
            loadDefaultCategories();
        }
    }, [refreshKey, isAuthenticated]);

    // Завантаження українських книг (стара логіка)
    async function loadUkrainianBooks() {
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

    // Персоналізовані рекомендації через бекенд
    async function loadRecommendations() {
        setLoadingRecs(true);
        try {
            const data = await apiFetch("/recommendations");
            if (data.source === "personalized") {
                setCategoriesData(data.recommendationsByCat);
                const allRecs = Object.values(data.recommendationsByCat).flat().slice(0, 12);
                setRecommendations(allRecs);
            } else {
                setRecommendations(data.recommendations);
            }
        } catch (err) {
            console.error("Помилка завантаження рекомендацій", err);
            loadDefaultCategories(); // fallback
        } finally {
            setLoadingRecs(false);
        }
    }

    // Категорії для неавторизованих або fallback
    async function loadDefaultCategories() {
        const defaultCats = ["fiction", "science", "history", "fantasy"];
        const catBooks = {};
        for (const cat of defaultCats) {
            try {
                const res = await fetch(`https://www.googleapis.com/books/v1/volumes?q=subject:${cat}&maxResults=10`);
                const data = await res.json();
                const books = (data.items || []).map(item => ({
                    id: item.id,
                    title: item.volumeInfo?.title || "Без назви",
                    authors: item.volumeInfo?.authors || ["Невідомий автор"],
                    cover: item.volumeInfo?.imageLinks?.thumbnail || "https://via.placeholder.com/128x190?text=No+Cover",
                    pageCount: item.volumeInfo?.pageCount || 0,
                    previewLink: item.volumeInfo?.previewLink || "",
                }));
                catBooks[cat] = books;
            } catch (err) {
                console.error(`Помилка завантаження категорії ${cat}`, err);
                catBooks[cat] = [];
            }
        }
        setCategoriesData(catBooks);
        // Популярні книги для рядка "Рекомендовано"
        try {
            const res = await fetch("https://www.googleapis.com/books/v1/volumes?q=bestsellers&maxResults=12");
            const data = await res.json();
            const popular = (data.items || []).map(item => ({
                id: item.id,
                title: item.volumeInfo?.title || "Без назви",
                authors: item.volumeInfo?.authors || ["Невідомий автор"],
                cover: item.volumeInfo?.imageLinks?.thumbnail || "https://via.placeholder.com/128x190?text=No+Cover",
            }));
            setRecommendations(popular);
        } catch (err) {
            console.error(err);
        }
    }

    // Пошук (стара логіка)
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

    // Колбек після додавання книги (оновлює сторінку)
    const handleBookAdded = () => {
        setRefreshKey(prev => prev + 1);
    };

    // Допоміжна функція для назв категорій
    const getCategoryTitle = (catKey) => {
        const titles = {
            fiction: "Художня література",
            science: "Наука",
            history: "Історія",
            fantasy: "Фентезі",
        };
        return titles[catKey] || catKey.charAt(0).toUpperCase() + catKey.slice(1);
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

            {/* Рядок рекомендацій */}
            {recommendations.length > 0 && (
                <BookRow
                    title={isAuthenticated ? "Рекомендовано для вас" : "Популярні книги"}
                    books={recommendations}
                    onAdd={handleBookAdded}
                />
            )}

            {/* Динамічні категорії */}
            {Object.entries(categoriesData).map(([cat, books]) => {
                if (books.length === 0) return null;
                return (
                    <BookRow
                        key={cat}
                        title={getCategoryTitle(cat)}
                        books={books}
                        onAdd={handleBookAdded}
                    />
                );
            })}

            {/* Рядок українських книг */}
            {ukrainianBooks.length > 0 && (
                <BookRow title="Популярні українські книги" books={ukrainianBooks} onAdd={handleBookAdded} />
            )}
        </div>
    );
}

export default Home;