import { useState } from "react";
import {
    createChecklist,
    updateChecklist,
    deleteChecklist,
    addChecklistItem,
    updateChecklistItem,
    deleteChecklistItem
} from "../../services/cardService.js";

// onChange receives a function: (previousChecklists) => newChecklists
function Checklist({ checklist, onChange, onError }) {
    const [renaming, setRenaming] = useState(false);
    const [title, setTitle] = useState(checklist.title);
    const [newItem, setNewItem] = useState("");
    const [editingId, setEditingId] = useState(null);
    const [editText, setEditText] = useState("");
    const [busy, setBusy] = useState(false);

    const items = checklist.items || [];
    const done = items.filter((item) => item.isChecked).length;
    const percent = items.length ? Math.round((done / items.length) * 100) : 0;

    const run = async (action) => {
        if (busy) return;
        try {
            setBusy(true);
            onError("");
            await action();
        } catch (err) {
            onError(err.message);
        } finally {
            setBusy(false);
        }
    };

    const replaceChecklist = (updated) =>
        onChange((list) => list.map((c) => (c._id === updated._id ? updated : c)));

    const replaceItems = (nextItems) =>
        onChange((list) =>
            list.map((c) => (c._id === checklist._id ? { ...c, items: nextItems(c.items || []) } : c))
        );

    const handleRename = (event) => {
        event.preventDefault();
        if (!title.trim()) return;
        run(async () => {
            const data = await updateChecklist(checklist._id, { title: title.trim() });
            replaceChecklist(data.checklist);
            setRenaming(false);
        });
    };

    const handleDeleteChecklist = () => {
        if (!window.confirm(`Delete checklist "${checklist.title}"?`)) return;
        run(async () => {
            await deleteChecklist(checklist._id);
            onChange((list) => list.filter((c) => c._id !== checklist._id));
        });
    };

    const handleAddItem = (event) => {
        event.preventDefault();
        if (!newItem.trim()) return;
        run(async () => {
            const data = await addChecklistItem(checklist._id, newItem.trim());
            replaceItems((current) => [...current, data.item]);
            setNewItem("");
        });
    };

    const handleToggle = (item) =>
        run(async () => {
            const data = await updateChecklistItem(item._id, { isChecked: !item.isChecked });
            replaceItems((current) => current.map((i) => (i._id === item._id ? data.item : i)));
        });

    const handleSaveItem = (itemId) => {
        if (!editText.trim()) return;
        run(async () => {
            const data = await updateChecklistItem(itemId, { text: editText.trim() });
            replaceItems((current) => current.map((i) => (i._id === itemId ? data.item : i)));
            setEditingId(null);
        });
    };

    const handleDeleteItem = (itemId) =>
        run(async () => {
            await deleteChecklistItem(itemId);
            replaceItems((current) => current.filter((i) => i._id !== itemId));
        });

    return (
        <div className="cd-checklist">
            <div className="cd-section-head">
                {renaming ? (
                    <form className="cd-row cd-grow" onSubmit={handleRename}>
                        <input
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            maxLength={200}
                            autoFocus
                            aria-label="Checklist title"
                        />
                        <button type="submit" className="cd-btn cd-btn-primary" disabled={busy}>Save</button>
                        <button type="button" className="cd-btn" onClick={() => setRenaming(false)}>Cancel</button>
                    </form>
                ) : (
                    <>
                        <h4 className="cd-checklist-title">{checklist.title}</h4>
                        <div className="cd-row">
                            <button
                                type="button"
                                className="cd-link"
                                onClick={() => {
                                    setTitle(checklist.title);
                                    setRenaming(true);
                                }}
                            >
                                Rename
                            </button>
                            <button type="button" className="cd-link cd-link-danger" onClick={handleDeleteChecklist}>
                                Delete
                            </button>
                        </div>
                    </>
                )}
            </div>

            <div className="cd-progress-row">
                <span>{percent}%</span>
                <div
                    className="cd-progress"
                    role="progressbar"
                    aria-valuenow={percent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                >
                    <div className="cd-progress-fill" style={{ width: `${percent}%` }} />
                </div>
            </div>

            <ul className="cd-item-list">
                {items.map((item) => (
                    <li key={item._id} className="cd-item">
                        <input
                            type="checkbox"
                            checked={item.isChecked}
                            onChange={() => handleToggle(item)}
                            disabled={busy}
                            aria-label={item.text}
                        />

                        {editingId === item._id ? (
                            <div className="cd-row cd-grow">
                                <input
                                    type="text"
                                    value={editText}
                                    onChange={(e) => setEditText(e.target.value)}
                                    maxLength={500}
                                    autoFocus
                                    aria-label="Item text"
                                />
                                <button
                                    type="button"
                                    className="cd-btn cd-btn-primary"
                                    onClick={() => handleSaveItem(item._id)}
                                    disabled={busy}
                                >
                                    Save
                                </button>
                                <button type="button" className="cd-btn" onClick={() => setEditingId(null)}>
                                    Cancel
                                </button>
                            </div>
                        ) : (
                            <>
                                <span className={item.isChecked ? "cd-item-text cd-done" : "cd-item-text"}>
                                    {item.text}
                                </span>
                                <button
                                    type="button"
                                    className="cd-link"
                                    onClick={() => {
                                        setEditingId(item._id);
                                        setEditText(item.text);
                                    }}
                                >
                                    Edit
                                </button>
                                <button
                                    type="button"
                                    className="cd-icon-btn"
                                    onClick={() => handleDeleteItem(item._id)}
                                    disabled={busy}
                                    aria-label={`Delete item ${item.text}`}
                                    title="Delete item"
                                >
                                    ✕
                                </button>
                            </>
                        )}
                    </li>
                ))}
            </ul>

            <form className="cd-row" onSubmit={handleAddItem}>
                <input
                    type="text"
                    value={newItem}
                    onChange={(e) => setNewItem(e.target.value)}
                    placeholder="Add an item"
                    maxLength={500}
                />
                <button type="submit" className="cd-btn" disabled={busy || !newItem.trim()}>
                    Add
                </button>
            </form>
        </div>
    );
}

function CardChecklists({ cardId, checklists, onChange }) {
    const [title, setTitle] = useState("");
    const [creating, setCreating] = useState(false);
    const [error, setError] = useState("");

    const handleCreate = async (event) => {
        event.preventDefault();
        if (creating) return;

        try {
            setCreating(true);
            setError("");
            const data = await createChecklist(cardId, title.trim() || "Checklist");
            onChange((list) => [...list, data.checklist]);
            setTitle("");
        } catch (err) {
            setError(err.message);
        } finally {
            setCreating(false);
        }
    };

    return (
        <section className="cd-section">
            <h3 className="cd-section-title">Checklists</h3>

            {checklists.map((checklist) => (
                <Checklist key={checklist._id} checklist={checklist} onChange={onChange} onError={setError} />
            ))}

            <form className="cd-row" onSubmit={handleCreate}>
                <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="New checklist title"
                    maxLength={200}
                />
                <button type="submit" className="cd-btn" disabled={creating}>
                    Add checklist
                </button>
            </form>

            {error && <p className="cd-error" role="alert">{error}</p>}
        </section>
    );
}

export default CardChecklists;
