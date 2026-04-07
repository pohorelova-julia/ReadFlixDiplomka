// src/pages/Home.jsx
import { useState } from "react";
import HeroBanner from "../components/HeroBanner";

function Home() {
  const [search, setSearch] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useState(() => {
    const token = localStorage.getItem("token");
    setIsAuthenticated(!!token);
  }, []);

  function handleSearch(e) {
    e.preventDefault();
    // Поиск отключён – книги не выводятся
    alert("Поиск книг временно отключён");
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

        {/* Все, что связано с отображением книг, удалено */}
        <p style={{ textAlign: "center", marginTop: "2rem" }}>
          Відображення книг вимкнено. Ви можете додавати свої книги через бібліотеку.
        </p>
      </div>
  );
}

export default Home;