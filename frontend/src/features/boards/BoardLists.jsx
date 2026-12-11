import { useEffect, useState } from "react";
import { getBoardLists, addBoardList } from "../../services/listService.js";
import "./BoardLists.css";


export default function BoardLists({ boardId }) {
    const [lists, setLists] = useState([]);
    const [title, setTitle] = useState("");
    const [isAddingList, setIsAddingList] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;

        async function loadLists() {
            try {
                const data = await getBoardLists(boardId);
                if (active) setLists(data.lists);
            } catch (err) {
                if (active) setError(err.message);
            } finally {
                if (active) setLoading(false);
            }
        }

        loadLists();

        return () => {
            active = false;
        };
    }, [boardId]);

    async function handleAddList(event) {
        event.preventDefault();

        const name = title.trim();
        if (!name || saving) return;

        setSaving(true);
        setError("");

        try {
            const data = await addBoardList(boardId, name);
            setLists(current => [...current, data.list]);
            setTitle("");
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    }

    if (loading) return <p>Loading lists...</p>;

    return (
        <section className="board-lists" aria-label="Board lists">
            {lists.map(list => (
                <article key={list._id}>
                    <h3>{list.title}</h3>
                </article>
            ))}
            {isAddingList ? (
            <form onSubmit={handleAddList}>
                <label htmlFor="list-title">List name</label>
                <input
                    id="list-title"
                    placeholder="e.g. To Do"
                    value={title}
                    onChange={event => setTitle(event.target.value)}
                    disabled={saving}
                />
                <button type="submit" disabled={saving || !title.trim()}>
                    {saving ? "Adding..." : "Add list"}
                </button>
            </form>
            ) : (
                <button
                    type="button"
                    className="add-list-trigger"
                    onClick={() => setIsAddingList(true)}
                >
                    + Add another list
                </button>
            )}

            {error && <p role="alert">{error}</p>}
        </section>
    );
}