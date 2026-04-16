import { useState, useEffect } from "react";
import { apiFetch } from "../services/api";

function BookLibraryStats({ bookId }) {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchStats() {
            try {
                const data = await apiFetch(`/books/${bookId}/library-stats`);
                setStats(data);
            } catch (err) {
                console.error("Помилка завантаження статистики книги", err);
            } finally {
                setLoading(false);
            }
        }
        if (bookId) fetchStats();
    }, [bookId]);

    if (loading) return <div className="book-library-stats">Завантаження...</div>;
    if (!stats || stats.total === 0) return null;

    const { total, in_progress, completed, planned } = stats;
    const segments = [
        { label: "Читають", value: in_progress, colorClass: "in-progress" },
        { label: "Прочитано", value: completed, colorClass: "completed" },
        { label: "У планах", value: planned, colorClass: "planned" }
    ];

    return (
        <div className="book-library-stats">
            <div className="stats-total">
                У списках у <strong>{total}</strong> {total === 1 ? "особи" : "осіб"}
            </div>
            <div className="stats-bar">
                {segments.map(seg => (
                    <div
                        key={seg.label}
                        className={`stats-bar-segment ${seg.colorClass}`}
                        style={{ width: `${total ? (seg.value / total) * 100 : 0}%` }}
                    />
                ))}
            </div>
            <div className="stats-legend">
                {segments.map(seg => {
                    const percent = total ? ((seg.value / total) * 100).toFixed(1) : "0.0";
                    return (
                        <div key={seg.label} className="legend-item">
                            <span className={`legend-color ${seg.colorClass}`} />
                            <span>{seg.label}</span>
                            <span className="legend-value">{percent}% ({seg.value})</span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

export default BookLibraryStats;