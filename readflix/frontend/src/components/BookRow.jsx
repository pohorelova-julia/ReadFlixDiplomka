import BookCard from "./BookCard";

function BookRow({ title, books = [] }) {
  if (!books.length) return null;

  return (
    <section className="row-section">
      <h2>{title}</h2>
      <div className="book-row">
        {books.map((book) => (
          <BookCard key={book.id} book={book} />
        ))}
      </div>
    </section>
  );
}

export default BookRow;