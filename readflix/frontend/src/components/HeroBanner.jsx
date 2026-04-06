// src/components/HeroBanner.jsx
import { Link } from "react-router-dom";

function HeroBanner({ isAuthenticated }) {
  return (
      <section className="hero">
        <div className="hero-content">
          <p className="hero-label">READFLIX ORIGINAL</p>
          <h1>Читай онлайн. EPUB + PDF. Веди свій прогрес.</h1>
          <p className="hero-text">
            Netflix-style бібліотека книг, нотатки, графік читання, досягнення,
            власна бібліотека і онлайн-reader в одному місці.
          </p>

          <div className="hero-actions">
            {/* Кнопка "Почати" – тільки для неавторизованих */}
            {!isAuthenticated && (
                <Link to="/register" className="btn btn-primary hero-btn">
                  Почати
                </Link>
            )}
            <Link to="/library" className="btn btn-secondary hero-btn">
              Моя бібліотека
            </Link>
          </div>
        </div>
      </section>
  );
}

export default HeroBanner;