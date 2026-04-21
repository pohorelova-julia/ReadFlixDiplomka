import { useEffect, useState } from "react";
import HeroBanner from "../components/HeroBanner";
import BookRow from "../components/BookRow";
import { apiFetch } from "../services/api";

function Home() {
    const [searchResults, setSearchResults] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [loading, setLoading] = useState(true);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);

    const [recommendations, setRecommendations] = useState([]);
    const [categoriesData, setCategoriesData] = useState({});
    const [selectedCategory, setSelectedCategory] = useState("fiction");
    const [categoryResults, setCategoryResults] = useState([]);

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
        loadRecommendations();
        fetchCategoryBooks(selectedCategory);
    }, [refreshKey, isAuthenticated]);

    async function loadRecommendations() {
        try {
            const data = await apiFetch("/books/recommendations");
            setRecommendations(data);
        } catch (err) {
            console.error("Помилка завантаження рекомендацій", err);
        }
    }

    async function fetchCategoryBooks(categoryValue) {
        setLoading(true);
        try {
            const books = await apiFetch(`/books/genre/${encodeURIComponent(categoryValue)}`);
            setCategoryResults(books);
        } catch (err) {
            console.error("Помилка завантаження категорії:", err);
            setCategoryResults([]);
        } finally {
            setLoading(false);
        }
    }

    async function handleSearch(e) {
        e.preventDefault();
        if (!searchTerm.trim()) return;
        setLoading(true);
        try {
            const results = await apiFetch(`/books/search?q=${encodeURIComponent(searchTerm)}`);
            setSearchResults(results);
        } catch (err) {
            console.error(err);
            setSearchResults([]);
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

    return (
        <div className="home-page">
            <HeroBanner isAuthenticated={isAuthenticated} />

            <section className="search-section-enhanced">
                <form className="search-form" onSubmit={handleSearch}>
                    <input
                        type="text"
                        placeholder="Знайти книгу (автор, назва, жанр)..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="search-input"
                    />
                    <button className="btn btn-primary search-btn" type="submit">
                        Пошук
                    </button>
                </form>

                <div className="category-filter" style={{ marginTop: "1rem", display: "flex", justifyContent: "center" }}>
                    <select className="category-select" value={selectedCategory} onChange={handleCategoryChange}>
                        {categories.map((cat) => (
                            <option key={cat.value} value={cat.value}>{cat.label}</option>
                        ))}
                    </select>
                </div>
            </section>

            {loading ? (
                <div className="loading-container"><div className="loader"></div></div>
            ) : (
                <>
                    {searchResults.length > 0 && (
                        <BookRow title="Результати пошуку" books={searchResults} onAdd={handleBookAdded} />
                    )}
                    {categoryResults.length > 0 && (
                        <BookRow title={`Категорія: ${categories.find(c => c.value === selectedCategory)?.label}`} books={categoryResults} onAdd={handleBookAdded} />
                    )}
                    {recommendations.length > 0 && (
                        <BookRow title={isAuthenticated ? "Рекомендовано для вас" : "Популярні книги"} books={recommendations} onAdd={handleBookAdded} />
                    )}
                </>
            )}
        </div>
    );
}

export default Home;