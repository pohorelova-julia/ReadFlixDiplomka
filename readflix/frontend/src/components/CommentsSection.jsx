// frontend/src/components/CommentsSection.jsx
import { useState, useEffect } from "react";
import { apiFetch } from "../services/api";
import { useAuth } from "../context/AuthContext";

function CommentsSection({ bookId }) {
    const { user } = useAuth();
    const [comments, setComments] = useState([]);
    const [newComment, setNewComment] = useState("");
    const [replyTo, setReplyTo] = useState(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    const loadComments = async () => {
        try {
            const data = await apiFetch(`/comments/${bookId}`);
            setComments(data);
        } catch (err) {
            console.error("Помилка завантаження коментарів", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadComments();
    }, [bookId]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!newComment.trim()) return;
        if (!user) {
            alert("Увійдіть, щоб залишити коментар");
            return;
        }

        setSubmitting(true);
        try {
            const payload = {
                bookId,
                text: newComment,
                parentId: replyTo?.id || null
            };
            const created = await apiFetch("/comments", {
                method: "POST",
                body: JSON.stringify(payload)
            });
            // Оптимістичне оновлення: додаємо новий коментар до локального стану
            if (replyTo) {
                setComments(prev => prev.map(c => {
                    if (c.id === replyTo.id) {
                        return { ...c, replies: [created, ...(c.replies || [])] };
                    }
                    return c;
                }));
            } else {
                setComments(prev => [created, ...prev]);
            }
            setNewComment("");
            setReplyTo(null);
        } catch (err) {
            console.error(err);
            alert("Не вдалося додати коментар");
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (commentId) => {
        if (!window.confirm("Видалити коментар?")) return;
        try {
            await apiFetch(`/comments/${commentId}`, { method: "DELETE" });
            // Оновлюємо стан, видаляючи коментар та його відповіді
            const filterTree = (list) => {
                return list.filter(c => {
                    if (c.id === commentId) return false;
                    if (c.replies) c.replies = filterTree(c.replies);
                    return true;
                });
            };
            setComments(prev => filterTree([...prev]));
        } catch (err) {
            console.error(err);
            alert("Помилка видалення");
        }
    };

    const CommentItem = ({ comment, depth = 0 }) => {
        const isAuthor = user?.id === comment.userId;
        const date = new Date(comment.createdAt).toLocaleString();

        return (
            <div className="comment-item" style={{ marginLeft: depth * 20 }}>
                <div className="comment-header">
                    <span className="comment-author">{comment.userName}</span>
                    <span className="comment-date">{date}</span>
                    {isAuthor && (
                        <button
                            className="btn-icon"
                            onClick={() => handleDelete(comment.id)}
                            title="Видалити"
                        >
                            🗑️
                        </button>
                    )}
                </div>
                <p className="comment-text">{comment.text}</p>
                {user && (
                    <button
                        className="btn-link"
                        onClick={() => setReplyTo(comment)}
                    >
                        Відповісти
                    </button>
                )}
                {comment.replies?.length > 0 && (
                    <div className="replies">
                        {comment.replies.map(reply => (
                            <CommentItem key={reply.id} comment={reply} depth={depth + 1} />
                        ))}
                    </div>
                )}
            </div>
        );
    };

    if (loading) return <div>Завантаження коментарів...</div>;

    return (
        <div className="comments-section">
            <h3>Коментарі ({comments.length})</h3>

            {user ? (
                <form onSubmit={handleSubmit} className="comment-form">
                    {replyTo && (
                        <div className="replying-to">
                            Відповідь для <strong>{replyTo.userName}</strong>
                            <button type="button" onClick={() => setReplyTo(null)}>Скасувати</button>
                        </div>
                    )}
                    <textarea
                        value={newComment}
                        onChange={(e) => setNewComment(e.target.value)}
                        placeholder={replyTo ? "Напишіть відповідь..." : "Поділіться враженнями про книгу..."}
                        rows="3"
                        required
                    />
                    <button type="submit" className="btn btn-primary" disabled={submitting}>
                        {submitting ? "Відправка..." : (replyTo ? "Відповісти" : "Залишити коментар")}
                    </button>
                </form>
            ) : (
                <p className="muted">Увійдіть, щоб залишити коментар.</p>
            )}

            <div className="comments-list">
                {comments.length === 0 ? (
                    <p>Поки що немає коментарів. Будьте першим!</p>
                ) : (
                    comments.map(comment => (
                        <CommentItem key={comment.id} comment={comment} />
                    ))
                )}
            </div>
        </div>
    );
}

export default CommentsSection;