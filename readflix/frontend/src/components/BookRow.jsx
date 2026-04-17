// frontend/src/components/BookRow.jsx
import { useRef, useState, useEffect } from "react";
import BookCard from "./BookCard";

function BookRow({ title, books = [], onAdd }) {
    const rowRef = useRef(null);
    const [showLeftArrow, setShowLeftArrow] = useState(false);
    const [showRightArrow, setShowRightArrow] = useState(false);
    const [isHovered, setIsHovered] = useState(false);

    const checkScroll = () => {
        if (rowRef.current) {
            const { scrollLeft, scrollWidth, clientWidth } = rowRef.current;
            setShowLeftArrow(scrollLeft > 0);
            setShowRightArrow(scrollLeft < scrollWidth - clientWidth - 1);
        }
    };

    useEffect(() => {
        checkScroll();
        const currentRef = rowRef.current;
        if (currentRef) {
            currentRef.addEventListener("scroll", checkScroll);
            window.addEventListener("resize", checkScroll);
        }
        return () => {
            if (currentRef) {
                currentRef.removeEventListener("scroll", checkScroll);
            }
            window.removeEventListener("resize", checkScroll);
        };
    }, [books]);

    const scroll = (direction) => {
        if (rowRef.current) {
            const scrollAmount = rowRef.current.clientWidth * 0.75;
            rowRef.current.scrollBy({
                left: direction === "left" ? -scrollAmount : scrollAmount,
                behavior: "smooth"
            });
        }
    };

    if (!books.length) return null;

    return (
        <section
            className="book-row-container"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            <h2 className="row-title">{title}</h2>
            <div className="row-wrapper">
                {showLeftArrow && isHovered && (
                    <button
                        className="scroll-arrow scroll-arrow-left"
                        onClick={() => scroll("left")}
                        aria-label="Прокрутити ліворуч"
                    >
                        ‹
                    </button>
                )}
                <div className="book-row-scroll" ref={rowRef}>
                    {books.map((book) => (
                        <BookCard key={book.id} book={book} onAdd={onAdd} />
                    ))}
                </div>
                {showRightArrow && isHovered && (
                    <button
                        className="scroll-arrow scroll-arrow-right"
                        onClick={() => scroll("right")}
                        aria-label="Прокрутити праворуч"
                    >
                        ›
                    </button>
                )}
            </div>
        </section>
    );
}

export default BookRow;