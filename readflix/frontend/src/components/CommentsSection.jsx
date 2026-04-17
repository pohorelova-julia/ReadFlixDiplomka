// frontend/src/components/CommentsSection.jsx
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../services/api";
import { useAuth } from "../context/AuthContext";

function FormattedCommentText({ text }) {
    if (!text) return null;

    const parseSpoilers = (input) => {
        const parts = [];
        const regex = /\|\|(.*?)\|\|/g;
        let lastIndex = 0;
        let match;

        while ((match = regex.exec(input)) !== null) {
            if (match.index > lastIndex) {
                parts.push({
                    type: 'text',
                    content: input.slice(lastIndex, match.index)
                });
            }
            parts.push({
                type: 'spoiler',
                content: match[1]
            });
            lastIndex = regex.lastIndex;
        }

        if (lastIndex < input.length) {
            parts.push({
                type: 'text',
                content: input.slice(lastIndex)
            });
        }

        return parts;
    };

    const parts = parseSpoilers(text);

    return (
        <>
            {parts.map((part, index) => {
                if (part.type === 'text') {
                    return <span key={index}>{part.content}</span>;
                } else {
                    return <SpoilerText key={index} hiddenText={part.content} />;
                }
            })}
        </>
    );
}

function SpoilerText({ hiddenText }) {
    const [revealed, setRevealed] = useState(false);

    return (
        <span
            className={`spoiler ${revealed ? 'spoiler-revealed' : ''}`}
            onClick={() => setRevealed(!revealed)}
            title={revealed ? "Прихований текст" : "Натисніть, щоб показати спойлер"}
        >
            {revealed ? hiddenText : 'СПОЙЛЕР'}
        </span>
    );
}

function CommentsSection({ bookId }) {
    const { user } = useAuth();
    const [comments, setComments] = useState([]);
    const [newComment, setNewComment] = useState("");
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
                parentId: null
            };
            const created = await apiFetch("/comments", {
                method: "POST",
                body: JSON.stringify(payload)
            });
            setComments(prev => [created, ...prev]);
            setNewComment("");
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

    const handleUpdate = async (commentId, newText) => {
        try {
            const updated = await apiFetch(`/comments/${commentId}`, {
                method: "PATCH",
                body: JSON.stringify({ text: newText })
            });
            const updateTree = (list) => {
                return list.map(c => {
                    if (c.id === commentId) {
                        return { ...c, text: updated.text };
                    }
                    if (c.replies) {
                        return { ...c, replies: updateTree(c.replies) };
                    }
                    return c;
                });
            };
            setComments(prev => updateTree(prev));
            return true;
        } catch (err) {
            console.error(err);
            alert("Помилка редагування");
            return false;
        }
    };

    const CommentItem = ({ comment, depth = 0 }) => {
        const isAuthor = user?.id === comment.userId;
        const date = new Date(comment.createdAt).toLocaleString();
        const canViewProfile = comment.isProfilePublic || isAuthor;

        const [isEditing, setIsEditing] = useState(false);
        const [editText, setEditText] = useState(comment.text);
        const [isSaving, setIsSaving] = useState(false);
        const [showReplyForm, setShowReplyForm] = useState(false);
        const [replyText, setReplyText] = useState("");
        const [isReplying, setIsReplying] = useState(false);

        const handleSave = async () => {
            if (!editText.trim()) return;
            setIsSaving(true);
            const success = await handleUpdate(comment.id, editText);
            setIsSaving(false);
            if (success) {
                setIsEditing(false);
            }
        };

        const handleCancel = () => {
            setEditText(comment.text);
            setIsEditing(false);
        };

        const handleReplySubmit = async (e) => {
            e.preventDefault();
            if (!replyText.trim()) return;
            if (!user) {
                alert("Увійдіть, щоб відповісти");
                return;
            }

            setIsReplying(true);
            try {
                const payload = {
                    bookId,
                    text: replyText,
                    parentId: comment.id
                };
                const created = await apiFetch("/comments", {
                    method: "POST",
                    body: JSON.stringify(payload)
                });
                setComments(prev => {
                    const updateReplies = (list) => {
                        return list.map(c => {
                            if (c.id === comment.id) {
                                return { ...c, replies: [created, ...(c.replies || [])] };
                            }
                            if (c.replies) {
                                return { ...c, replies: updateReplies(c.replies) };
                            }
                            return c;
                        });
                    };
                    return updateReplies(prev);
                });
                setReplyText("");
                setShowReplyForm(false);
            } catch (err) {
                console.error(err);
                alert("Не вдалося додати відповідь");
            } finally {
                setIsReplying(false);
            }
        };

        return (
            <div className="comment-item" style={{ marginLeft: depth > 0 ? 32 : 0 }}>
                <div className="comment-avatar">
                    {comment.avatar ? (
                        <img src={comment.avatar} alt={comment.userName} className="avatar-image" />
                    ) : (
                        comment.userName?.charAt(0).toUpperCase() || '?'
                    )}
                </div>
                <div className="comment-body">
                    <div className="comment-header">
                        {canViewProfile ? (
                            <Link to={`/user/${comment.userId}`} className="comment-author-link">
                                {comment.userName}
                            </Link>
                        ) : (
                            <span className="comment-author">{comment.userName}</span>
                        )}
                        <span className="comment-date">{date}</span>
                        {isAuthor && !isEditing && (
                            <div className="comment-actions">
                                <button
                                    className="btn-icon"
                                    onClick={() => setIsEditing(true)}
                                    title="Редагувати"
                                >
                                    ✏️
                                </button>
                                <button
                                    className="btn-icon"
                                    onClick={() => handleDelete(comment.id)}
                                    title="Видалити"
                                >
                                    🗑️
                                </button>
                            </div>
                        )}
                    </div>

                    {isEditing ? (
                        <div className="comment-edit-form">
                            <textarea
                                className="edit-comment-textarea"
                                value={editText}
                                onChange={(e) => setEditText(e.target.value)}
                                rows="3"
                                disabled={isSaving}
                                placeholder="Відредагуйте ваш коментар..."
                            />
                            <div className="edit-actions">
                                <button
                                    className="btn btn-primary btn-sm"
                                    onClick={handleSave}
                                    disabled={isSaving}
                                >
                                    {isSaving ? "Збереження..." : "Зберегти"}
                                </button>
                                <button
                                    className="btn btn-outline btn-sm"
                                    onClick={handleCancel}
                                    disabled={isSaving}
                                >
                                    Скасувати
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="comment-text">
                            <FormattedCommentText text={comment.text} />
                        </div>
                    )}

                    {user && !isEditing && (
                        <button
                            className="btn-link"
                            onClick={() => setShowReplyForm(!showReplyForm)}
                        >
                            Відповісти
                        </button>
                    )}

                    {showReplyForm && user && (
                        <form onSubmit={handleReplySubmit} className="reply-form">
                            <textarea
                                value={replyText}
                                onChange={(e) => setReplyText(e.target.value)}
                                placeholder={`Відповідь для ${comment.userName}...`}
                                rows="2"
                                required
                                disabled={isReplying}
                            />
                            <div className="reply-form-actions">
                                <button
                                    type="submit"
                                    className="btn btn-primary btn-sm"
                                    disabled={isReplying}
                                >
                                    {isReplying ? "Відправка..." : "Відповісти"}
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-outline btn-sm"
                                    onClick={() => setShowReplyForm(false)}
                                    disabled={isReplying}
                                >
                                    Скасувати
                                </button>
                            </div>
                        </form>
                    )}

                    {comment.replies?.length > 0 && (
                        <div className="replies">
                            {comment.replies.map(reply => (
                                <CommentItem key={reply.id} comment={reply} depth={depth + 1} />
                            ))}
                        </div>
                    )}
                </div>
            </div>
        );
    };

    if (loading) return <div className="loading">Завантаження коментарів...</div>;

    return (
        <div className="comments-section">
            <h3 className="comments-title">Коментарі ({comments.length})</h3>

            {user ? (
                <form onSubmit={handleSubmit} className="comment-form">
                    <textarea
                        value={newComment}
                        onChange={(e) => setNewComment(e.target.value)}
                        placeholder="Поділіться враженнями про книгу... (спойлер: ||текст||)"
                        rows="3"
                        required
                    />
                    <button type="submit" className="btn btn-primary" disabled={submitting}>
                        {submitting ? "Відправка..." : "Залишити коментар"}
                    </button>
                </form>
            ) : (
                <p className="muted">Увійдіть, щоб залишити коментар.</p>
            )}

            <div className="comments-list">
                {comments.length === 0 ? (
                    <p className="no-comments">Поки що немає коментарів. Будьте першим!</p>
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