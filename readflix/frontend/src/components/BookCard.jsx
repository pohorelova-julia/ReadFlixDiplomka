import { Link } from "react-router-dom";

function BookCard({ book }) {
  return (
    <Link to={`/book/${book.id}`} className="book-card">
      <img
        src={book.image}
        alt={book.title}
        className="book-cover"
      />
      <div className="book-meta">
        <h3>{book.title}</h3>
        <p>{book.authors?.[0] || "Невідомий автор"}</p>
      </div>
    </Link>
  );
}

export default BookCard;