import { useEffect, useState } from "react";
import { apiFetch } from "../services/api";
import AddBookModal from "../components/AddBookModal";

function Library() {
  const [books, setBooks] = useState([]);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    loadBooks();
  }, []);

  async function loadBooks() {
    try {
      const data = await apiFetch("/library");
      setBooks(data);
    } catch (err) {
      console.error(err);
    }
  }

  async function updateProgress(id, value) {
    try {
      await apiFetch("/library/" + id, {
        method: "PATCH",
        body: JSON.stringify({
          progress: value
        })
      });

      loadBooks();
    } catch (err) {
      console.error(err);
    }
  }

  async function deleteBook(id) {
    try {
      await apiFetch("/library/" + id, {
        method: "DELETE"
      });

      loadBooks();
    } catch (err) {
      console.error(err);
    }
  }

  return (
    <div className="page">

      <h1>My Library</h1>

      <button
        className="btn btn-primary"
        onClick={() => setShowModal(true)}
      >
        Додати книгу
      </button>

      <div className="library-grid">

        {books.map((b) => (

          <div key={b.id} className="library-card">

            {b.cover && (
              <img
                src={b.cover}
                className="library-cover"
              />
            )}

            <h3>{b.title}</h3>

            <p>{b.author}</p>

            <p>{b.pages} pages</p>

            {/* PROGRESS BAR */}

            <div className="progress">

              <div
                className="progress-bar"
                style={{
                  width: (b.progress || 0) + "%"
                }}
              />

            </div>

            {/* CONTROLS */}

            <div className="library-controls">

              <button
                className="btn btn-outline"
                onClick={() =>
                  updateProgress(b.id, Math.min((b.progress || 0) + 10, 100))
                }
              >
                +10%
              </button>

              <button
                className="btn btn-outline"
                onClick={() =>
                  updateProgress(b.id, Math.max((b.progress || 0) - 10, 0))
                }
              >
                -10%
              </button>

              <button
                className="btn btn-danger"
                onClick={() => deleteBook(b.id)}
              >
                Видалити
              </button>

            </div>

          </div>

        ))}

      </div>

      {showModal && (
        <AddBookModal
          close={() => setShowModal(false)}
          refresh={loadBooks}
        />
      )}

    </div>
  );
}

export default Library;