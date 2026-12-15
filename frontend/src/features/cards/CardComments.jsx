import { useEffect, useState } from "react";
import { getComments, addComment, updateComment, deleteComment } from "../../services/cardService.js";
import Avatar from "./Avatar.jsx";
import CardAISummary from "./CardAISummary.jsx";

// reloadKey changes when another member added, edited or deleted a comment (real-time)
function CardComments({ cardId, currentUserId, reloadKey = 0 }) {
    const [comments, setComments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [newText, setNewText] = useState("");
    const [posting, setPosting] = useState(false);

    const [editingId, setEditingId] = useState(null);
    const [editText, setEditText] = useState("");
    const [busyId, setBusyId] = useState(null);

    useEffect(() => {
        let ignore = false;

        const load = async () => {
            try {
                if (reloadKey === 0) setLoading(true); // no spinner for live reloads
                setError("");
                const data = await getComments(cardId);
                if (!ignore) setComments(data.comments || []);
            } catch (err) {
                if (!ignore) setError(err.message);
            } finally {
                if (!ignore) setLoading(false);
            }
        };

        load();
        return () => {
            ignore = true;
        };
    }, [cardId, reloadKey]);

    const handleAdd = async (event) => {
        event.preventDefault();
        const text = newText.trim();
        if (!text || posting) return;

        try {
            setPosting(true);
            setError("");
            const data = await addComment(cardId, text);
            setComments((prev) => [...prev, data.comment]);
            setNewText("");
        } catch (err) {
            setError(err.message);
        } finally {
            setPosting(false);
        }
    };

    const startEdit = (comment) => {
        setEditingId(comment._id);
        setEditText(comment.text);
    };

    const cancelEdit = () => {
        setEditingId(null);
        setEditText("");
    };

    const handleSave = async (commentId) => {
        const text = editText.trim();
        if (!text || busyId) return;

        try {
            setBusyId(commentId);
            setError("");
            const data = await updateComment(commentId, text);
            setComments((prev) => prev.map((c) => (c._id === commentId ? data.comment : c)));
            cancelEdit();
        } catch (err) {
            setError(err.message);
        } finally {
            setBusyId(null);
        }
    };

    const handleDelete = async (commentId) => {
        if (busyId || !window.confirm("Delete this comment?")) return;

        try {
            setBusyId(commentId);
            setError("");
            await deleteComment(commentId);
            setComments((prev) => prev.filter((c) => c._id !== commentId));
        } catch (err) {
            setError(err.message);
        } finally {
            setBusyId(null);
        }
    };

    return (
        <section className="cd-section">
            <h3 className="cd-section-title">Comments {comments.length > 0 && <span>({comments.length})</span>}</h3>

            <CardAISummary cardId={cardId} commentCount={comments.length} />

            <form className="cd-comment-form" onSubmit={handleAdd}>
                <textarea
                    value={newText}
                    onChange={(e) => setNewText(e.target.value)}
                    placeholder="Write a comment..."
                    maxLength={2000}
                    rows={3}
                />
                <button type="submit" className="cd-btn cd-btn-primary" disabled={posting || !newText.trim()}>
                    {posting ? "Saving..." : "Save"}
                </button>
            </form>

            {error && <p className="cd-error" role="alert">{error}</p>}
            {loading && <p className="cd-muted">Loading comments...</p>}
            {!loading && comments.length === 0 && <p className="cd-muted">No comments yet.</p>}

            <ul className="cd-comment-list">
                {comments.map((comment) => {
                    const isMine = comment.author?._id === currentUserId;
                    const isEditing = editingId === comment._id;

                    return (
                        <li key={comment._id} className="cd-comment">
                            <Avatar user={comment.author} />
                            <div className="cd-comment-body">
                                <div className="cd-comment-meta">
                                    <strong>{comment.author?.fullName || "Unknown user"}</strong>
                                    <span>{new Date(comment.createdAt).toLocaleString()}</span>
                                    {comment.isEdited && <span>(edited)</span>}
                                </div>

                                {isEditing ? (
                                    <div className="cd-comment-edit">
                                        <textarea
                                            value={editText}
                                            onChange={(e) => setEditText(e.target.value)}
                                            maxLength={2000}
                                            rows={3}
                                            autoFocus
                                        />
                                        <div className="cd-row">
                                            <button
                                                type="button"
                                                className="cd-btn cd-btn-primary"
                                                onClick={() => handleSave(comment._id)}
                                                disabled={busyId === comment._id || !editText.trim()}
                                            >
                                                Save
                                            </button>
                                            <button type="button" className="cd-btn" onClick={cancelEdit}>
                                                Cancel
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <p className="cd-comment-text">{comment.text}</p>
                                )}

                                {isMine && !isEditing && (
                                    <div className="cd-row cd-comment-actions">
                                        <button type="button" className="cd-link" onClick={() => startEdit(comment)}>
                                            Edit
                                        </button>
                                        <button
                                            type="button"
                                            className="cd-link cd-link-danger"
                                            onClick={() => handleDelete(comment._id)}
                                            disabled={busyId === comment._id}
                                        >
                                            Delete
                                        </button>
                                    </div>
                                )}
                            </div>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}

export default CardComments;
