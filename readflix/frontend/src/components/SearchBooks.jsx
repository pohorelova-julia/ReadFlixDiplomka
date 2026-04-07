import { useState } from "react";

export default function SearchBooks() {
    const [query, setQuery] = useState("");
    const [books, setBooks] = useState([]);
    const [loading, setLoading] = useState(false);

    const handleSearch = async () => {
        if (!query.trim()) return;
        setLoading(true);
        try {
            const res = await fetch(`http://localhost:5000/api/books/search?q=${encodeURIComponent(query)}`);
            const data = await res.json();
            setBooks(data);
        } catch (err) {
            console.error(err);
            alert("Не вдалося знайти книги");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div>
            <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Назва української книги або автор"
            />
            <button onClick={handleSearch}>Шукати</button>

            {loading && <p>Завантаження...</p>}

            <div style={{ display: "flex", flexWrap: "wrap", gap: "20px" }}>
                {books.map((book) => (
                    <div key={book.id} style={{ width: "150px" }}>
                        <img
                            src={book.image}
                            alt={book.title}
                            style={{ width: "100%", height: "auto" }}
                            onError={(e) => (e.target.src = "/no-cover.png")}
                        />
                        <h4>{book.title}</h4>
                        <p>{book.authors?.join(", ") || "Невідомий автор"}</p>
                        <p>{book.pageCount} стор.</p>
                    </div>
                ))}
            </div>
        </div>
    );
}