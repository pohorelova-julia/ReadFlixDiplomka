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

    const [recommendations, setRecommendations] = useState([]);
    const [categoriesData, setCategoriesData] = useState({});
    const [loadingRecs, setLoadingRecs] = useState(false);

    // Стан для випадаючого меню категорій
    const [selectedCategory, setSelectedCategory] = useState("fiction");
    const [categoryResults, setCategoryResults] = useState([]);

    // Список категорій (українською) з відповідними значеннями для API
    const categories = [
        { label: "Художня література", value: "fiction" },
        { label: "Фентезі", value: "fantasy" },
        { label: "Наукова фантастика", value: "science fiction" },
        { label: "Детектив", value: "mystery" },
        { label: "Роман", value: "romance" },
        { label: "Історія", value: "history" },
        { label: "Біографія", value: "biography" },
        { label: "Поезія", value: "poetry" },
        { label: "Трилер", value: "thriller" },
        { label: "Жахи", value: "horror" },
    ];

    useEffect(() => {
        const token = localStorage.getItem("token");
        setIsAuthenticated(!!token);
    }, []);

    useEffect(() => {
        loadUkrainianBooks();
        if (isAuthenticated) {
            loadRecommendations();
        } else {
            loadDefaultCategories();
        }
        // Завантажуємо книги для початкової категорії
        fetchCategoryBooks(selectedCategory);
    }, [refreshKey, isAuthenticated]);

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
            loadDefaultCategories();
        } finally {
            setLoadingRecs(false);
        }
    }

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

    // Завантаження книг за вибраною категорією
    async function fetchCategoryBooks(categoryValue) {
        setLoading(true);
        try {
            const res = await fetch(
                `https://www.googleapis.com/books/v1/volumes?q=subject:${encodeURIComponent(categoryValue)}&maxResults=20`
            );
            const data = await res.json();
            const books = (data.items || []).map(item => ({
                id: item.id,
                title: item.volumeInfo?.title || "Без назви",
                authors: item.volumeInfo?.authors || ["Невідомий автор"],
                cover: item.volumeInfo?.imageLinks?.thumbnail || "https://via.placeholder.com/128x190?text=No+Cover",
                pageCount: item.volumeInfo?.pageCount || 0,
                previewLink: item.volumeInfo?.previewLink || "",
            }));
            setCategoryResults(books);
        } catch (err) {
            console.error("Помилка завантаження категорії:", err);
            setCategoryResults([]);
        } finally {
            setLoading(false);
        }
    }

    const handleCategoryChange = (e) => {
        const newCategory = e.target.value;
        setSelectedCategory(newCategory);
        fetchCategoryBooks(newCategory);
    };

    const handleBookAdded = () => {
        setRefreshKey(prev => prev + 1);
    };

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
        <div className="home-page">
            <HeroBanner isAuthenticated={isAuthenticated} />

            {/* Секція пошуку: текстовий рядок + випадаюче меню категорій */}
            <section className="search-section-enhanced">
                <form className="search-form" onSubmit={handleSearch}>
                    <input
                        type="text"
                        placeholder="Знайти українську книгу, автора або жанр..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="search-input"
                    />
                    <button className="btn btn-primary search-btn" type="submit">
                        <span>Пошук</span>
                    </button>
                </form>

                <div className="category-filter" style={{ marginTop: "1rem", display: "flex", justifyContent: "center" }}>
                    <select
                        className="category-select"
                        value={selectedCategory}
                        onChange={handleCategoryChange}
                    >
                        {categories.map((cat) => (
                            <option key={cat.value} value={cat.value}>
                                {cat.label}
                            </option>
                        ))}
                    </select>
                </div>
            </section>

            {loading ? (
                <div className="loading-container">
                    <div className="loader"></div>
                </div>
            ) : (
                <>
                    {/* Результати пошуку за текстом */}
                    {searchResults.length > 0 && (
                        <BookRow title="Результати пошуку" books={searchResults} onAdd={handleBookAdded} />
                    )}

                    {/* Результати за вибраною категорією */}
                    {categoryResults.length > 0 && (
                        <BookRow
                            title={`Категорія: ${categories.find(c => c.value === selectedCategory)?.label}`}
                            books={categoryResults}
                            onAdd={handleBookAdded}
                        />
                    )}

                    {/* Рекомендації / популярне */}
                    {recommendations.length > 0 && (
                        <BookRow
                            title={isAuthenticated ? "Рекомендовано для вас" : "Популярні книги"}
                            books={recommendations}
                            onAdd={handleBookAdded}
                        />
                    )}

                    {/* Категорії за замовчуванням (якщо не авторизований) */}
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

                    {ukrainianBooks.length > 0 && (
                        <BookRow title="Популярні українські книги" books={ukrainianBooks} onAdd={handleBookAdded} />
                    )}
                </>
            )}
        </div>
    );
}

export default Home;