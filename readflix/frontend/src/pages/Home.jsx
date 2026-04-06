// src/pages/Home.jsx
import { useEffect, useState } from "react";
import HeroBanner from "../components/HeroBanner";
import BookRow from "../components/BookRow";

function Home() {
  const [rows, setRows] = useState([]);
  const [search, setSearch] = useState("");
  const [searchBooks, setSearchBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    setIsAuthenticated(!!token);
    loadFeatured();
  }, []);

  async function fetchGoogleBooks(query, maxResults = 12) {
    const res = await fetch(
        `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=${maxResults}`
    );
    const data = await res.json();

    return (data.items || []).map((item) => ({
      id: item.id,
      title: item.volumeInfo?.title || "Без назви",
      authors: item.volumeInfo?.authors || ["Невідомий автор"],
      description: item.volumeInfo?.description || "Опис відсутній",
      image:
          item.volumeInfo?.imageLinks?.thumbnail ||
          "https://via.placeholder.com/128x190?text=No+Cover",
      publishedDate: item.volumeInfo?.publishedDate || "",
      categories: item.volumeInfo?.categories || [],
      pageCount: item.volumeInfo?.pageCount || 0,
      previewLink: item.volumeInfo?.previewLink || ""
    }));
  }

  async function loadFeatured() {
    try {
      const queries = [
        "bestseller fiction",
        "fantasy novels",
        "science fiction",
        "manga",
        "romance books"
      ];

      const results = await Promise.all(
          queries.map(async (query) => ({
            title: query,
            books: await fetchGoogleBooks(query, 10)
          }))
      );

      setRows(results);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  async function handleSearch(e) {
    e.preventDefault();

    if (!search.trim()) return;

    try {
      const books = await fetchGoogleBooks(search, 20);
      setSearchBooks(books);
    } catch (error) {
      console.error(error);
    }
  }

  return (
      <div className="page">
        <HeroBanner isAuthenticated={isAuthenticated} />

        <section className="search-section">
          <form className="search-box" onSubmit={handleSearch}>
            <input
                type="text"
                placeholder="Знайти книгу, автора або жанр..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
            />
            <button className="btn btn-primary" type="submit">
              Шукати
            </button>
          </form>
        </section>

        {searchBooks.length > 0 && (
            <BookRow title="Результати пошуку" books={searchBooks} />
        )}

        {loading ? (
            <p className="loading">Завантаження...</p>
        ) : (
            rows.map((row) => (
                <BookRow key={row.title} title={row.title} books={row.books} />
            ))
        )}
      </div>
  );
}

export default Home;