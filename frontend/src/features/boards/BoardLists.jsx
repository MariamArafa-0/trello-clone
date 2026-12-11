import { useEffect, useState } from "react";
import {
    getBoardLists, addBoardList, editBoardList, moveBoardList, deleteBoardList
} from "../../services/listService.js";
import CardDetailsModal from "../cards/CardDetailsModal.jsx";
import "./BoardLists.css";

function ListForm({ list, saving, onSave, onCancel }) {
    const [title, setTitle] = useState(list?.title ?? "");
    const [limit, setLimit] = useState(list?.wipLimit ?? "");

    function submit(event) {
        event.preventDefault();
        if (!title.trim() || saving) return;
        const changes = { title: title.trim() };
        if (list) changes.wipLimit = limit === "" ? null : Number(limit);
        onSave(changes);
    }

    return (
        <form className="list-form" onSubmit={submit}
            onKeyDown={event => { if (event.key === "Escape" && !saving) onCancel(); }}>
            <input autoFocus aria-label="List name" placeholder="Enter list name…"
                value={title} disabled={saving} onChange={event => setTitle(event.target.value)} />
            {list && (
                <label>Card limit (WIP)
                    <input type="number" min="1" step="1" placeholder="No limit"
                        value={limit} disabled={saving} onChange={event => setLimit(event.target.value)} />
                </label>
            )}
            <div className="list-actions">
                <button className="list-primary" disabled={saving || !title.trim()}>
                    {saving ? "Saving…" : list ? "Save" : "Add list"}
                </button>
                <button type="button" aria-label="Cancel" disabled={saving} onClick={onCancel}>×</button>
            </div>
        </form>
    );
}

export default function BoardLists({ boardId, members }) {
    const [lists, setLists] = useState(null);
    const [editing, setEditing] = useState(null);
    const [menu, setMenu] = useState(null);
    const [dragged, setDragged] = useState(null);
    const [cardId, setCardId] = useState(null);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [refresh, setRefresh] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        getBoardLists(boardId, controller.signal)
            .then(data => {
                if (!controller.signal.aborted) setLists(data.lists);
            })
            .catch(err => {
                if (!controller.signal.aborted) setError(err.message);
            });
        return () => controller.abort();
    }, [boardId, refresh]);

    function cancel() {
        setEditing(null);
        setMenu(null);
        setError("");
    }

    async function save(operation) {
        if (saving) return;
        setSaving(true);
        setError("");
        try {
            await operation();
            cancel();
            setRefresh(value => value + 1);
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    }

    function move(id, index) {
        if (!id || index < 0 || index >= lists.length || lists[index]._id === id) return;
        const others = lists.filter(item => item._id !== id);
        const beforeId = others[index]?._id ?? null;
        save(() => moveBoardList(boardId, id, beforeId));
    }

    function remove(list) {
        const confirmed = window.confirm(
            `Permanently delete "${list.title}" and all its cards (including archived cards) and comments? This cannot be undone.`
        );
        if (confirmed) save(() => deleteBoardList(boardId, list._id));
    }

    return (
        <section className="board-lists" aria-label="Board lists">
            {error && <div role="alert">{error} <button onClick={() => {
                setError("");
                setRefresh(value => value + 1);
            }}>Reload lists</button></div>}
            {!lists && !error && <p>Loading lists…</p>}
            {lists && <div className="list-row">
                {lists.map((list, index) => {
                    const id = list._id;
                    const count = list.cards.length;
                    const over = list.wipLimit != null && count > list.wipLimit;
                    return (
                        <article key={id} className={over ? "list-column over-limit" : "list-column"}
                            onDragOver={event => { if (dragged) event.preventDefault(); }}
                            onDrop={event => {
                                if (!dragged) return;
                                event.preventDefault();
                                move(dragged, index);
                                setDragged(null);
                            }}>
                            {editing === id ? (
                                <ListForm list={list} saving={saving} onCancel={cancel}
                                    onSave={changes => save(() => editBoardList(boardId, id, changes))} />
                            ) : (
                                <div className="list-heading">
                                    <h3 draggable={!saving && !editing} title="Drag to move list"
                                        onDragStart={event => {
                                            event.dataTransfer.setData("text/plain", id);
                                            event.dataTransfer.effectAllowed = "move";
                                            setDragged(id);
                                            setMenu(null);
                                        }}
                                        onDragEnd={() => setDragged(null)}>{list.title}</h3>
                                    <span>{count}{list.wipLimit != null && ` / ${list.wipLimit}`}</span>
                                    <button aria-label={`Actions for ${list.title}`} aria-expanded={menu === id}
                                        disabled={saving || !!editing}
                                        onClick={() => setMenu(menu === id ? null : id)}>•••</button>
                                </div>
                            )}
                            {over && <p className="list-warning">Over card limit</p>}
                            {menu === id && <div className="list-menu">
                                <button disabled={saving} onClick={() => {
                                    setMenu(null);
                                    setEditing(id);
                                }}>Edit name &amp; card limit</button>
                                <button disabled={saving || index === 0} onClick={() => move(id, index - 1)}>Move left</button>
                                <button disabled={saving || index === lists.length - 1} onClick={() => move(id, index + 1)}>Move right</button>
                                <button className="list-danger" disabled={saving} onClick={() => remove(list)}>Delete list</button>
                            </div>}
                            {list.cards.map(card => (
                                <button className="list-card" key={card._id} onClick={() => setCardId(card._id)}>
                                    {card.isComplete && "✓ "}{card.title}
                                </button>
                            ))}
                        </article>
                    );
                })}
                {editing === "new" ? (
                    <div className="list-column">
                        <ListForm saving={saving} onCancel={cancel}
                            onSave={({ title }) => save(() => addBoardList(boardId, title))} />
                    </div>
                ) : (
                    <button className="list-add" disabled={saving || !!editing}
                        onClick={() => { setMenu(null); setEditing("new"); }}>
                        + Add another list
                    </button>
                )}
            </div>}
            {cardId && <CardDetailsModal cardId={cardId} boardId={boardId} boardMembers={members}
                onClose={() => { setCardId(null); setRefresh(value => value + 1); }} />}
        </section>
    );
}
