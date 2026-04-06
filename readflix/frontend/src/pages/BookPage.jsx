import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { apiFetch } from "../services/api";

function BookPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [book, setBook] = useState(null);

  useEffect(() => {
    loadBook();
  }, [id]);

  async function loadBook() {
    try {
      const res = await fetch(`https://www.googleapis.com/books/v1/volumes/${id}`);
      const item = await res.json();

      const mappedBook = {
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
        language: item.volumeInfo?.language || "",
        previewLink: item.volumeInfo?.previewLink || ""
      };

      setBook(mappedBook);
    } catch (error) {
      console.error(error);
    }
  }

  async function startReading() {
    try {
      await apiFetch("/library", {
        method: "POST",
        body: JSON.stringify({
          title: book.title,
          author: book.authors?.[0] || "Unknown",
          pages: book.pageCount || 0,
          cover: book.image,
          type: "online",
          googleBooksId: book.id   // <-- send the Google Books ID
        })
      });
    } catch (err) {
      console.log("Книга вже могла бути в бібліотеці");
    }

    navigate(`/reader/${id}`);
  }

  if (!book) {
    return <div className="page"><p className="loading">Завантаження книги...</p></div>;
  }

  return (
      <div className="book-page">
        <div className="book-page-content">
          <img src={book.image} alt={book.title} className="book-page-cover" />

          <div className="book-page-info">
            <p className="hero-label">КНИГА</p>
            <h1>{book.title}</h1>

            <p className="book-authors">{book.authors?.join(", ")}</p>

            <div className="book-tags">
              <span>{book.publishedDate || "—"}</span>
              <span>{book.pageCount || 0} стор.</span>
              <span>{book.language?.toUpperCase() || "—"}</span>
            </div>

            <div
                className="book-description"
                dangerouslySetInnerHTML={{ __html: book.description }}
            />

            <div className="hero-actions">
              <button className="btn btn-primary" onClick={startReading}>
                Читати
              </button>

              {book.previewLink && (
                  <a
                      className="btn btn-secondary"
                      href={book.previewLink}
                      target="_blank"
                      rel="noreferrer"
                  >
                    Preview
                  </a>
              )}
            </div>
          </div>
        </div>
      </div>
  );
}

export default BookPage;