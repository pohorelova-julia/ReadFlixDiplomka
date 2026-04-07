import { useParams } from "react-router-dom";

function BookPage() {
  const { id } = useParams();

  return (
      <div className="page" style={{ textAlign: "center", padding: "2rem" }}>
        <h1>Сторінка книги недоступна</h1>
        <p>
          Перегляд книг зовнішніх API вимкнено. Ви можете читати лише ті книги, які
          додані через адмін-панель або модальне вікно додавання.
        </p>
        <p>ID запиту: {id}</p>
      </div>
  );
}

export default BookPage;