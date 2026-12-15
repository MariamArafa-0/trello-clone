import { useEffect, useState } from "react";
import {
    getBoardLabels,
    createLabel,
    deleteLabel,
    updateCardLabels
} from "../../services/cardService.js";
import { LABEL_COLORS } from "./labelColors.js";

function LabelChip({ label }) {
    return (
        <span className="cd-label" style={{ background: LABEL_COLORS[label.color] || "#999" }}>
            {label.name || "\u00A0"}
        </span>
    );
}

// refreshKey changes when another member created, renamed or deleted a label (real-time)
function CardLabels({ cardId, boardId, labels, onChange, refreshKey = 0 }) {
    const [open, setOpen] = useState(false);
    const [boardLabels, setBoardLabels] = useState([]);
    const [busyId, setBusyId] = useState(null);
    const [error, setError] = useState("");

    const [newName, setNewName] = useState("");
    const [newColor, setNewColor] = useState("green");
    const [creating, setCreating] = useState(false);

    useEffect(() => {
        let ignore = false;

        const load = async () => {
            try {
                const data = await getBoardLabels(boardId);
                if (!ignore) setBoardLabels(data.labels || []);
            } catch (err) {
                if (!ignore) setError(err.message);
            }
        };

        load();
        return () => {
            ignore = true;
        };
    }, [boardId, refreshKey]);

    const attachedIds = new Set(labels.map((label) => label._id));

    const toggle = async (labelId) => {
        if (busyId) return;

        try {
            setBusyId(labelId);
            setError("");
            const body = attachedIds.has(labelId) ? { remove: [labelId] } : { add: [labelId] };
            const data = await updateCardLabels(cardId, body);
            onChange(data.labels);
        } catch (err) {
            setError(err.message);
        } finally {
            setBusyId(null);
        }
    };

    const handleCreate = async (event) => {
        event.preventDefault();
        if (creating) return;

        try {
            setCreating(true);
            setError("");
            const data = await createLabel(boardId, { name: newName.trim(), color: newColor });
            setBoardLabels((prev) => [...prev, data.label]);
            setNewName("");
        } catch (err) {
            setError(err.message);
        } finally {
            setCreating(false);
        }
    };

    const handleDelete = async (labelId) => {
        if (busyId || !window.confirm("Delete this label from the whole board?")) return;

        try {
            setBusyId(labelId);
            setError("");
            await deleteLabel(labelId);
            setBoardLabels((prev) => prev.filter((label) => label._id !== labelId));
            onChange(labels.filter((label) => label._id !== labelId));
        } catch (err) {
            setError(err.message);
        } finally {
            setBusyId(null);
        }
    };

    return (
        <section className="cd-section">
            <div className="cd-section-head">
                <h3 className="cd-section-title">Labels</h3>
                <button type="button" className="cd-btn" onClick={() => setOpen((value) => !value)}>
                    {open ? "Done" : "Edit"}
                </button>
            </div>

            {labels.length === 0 ? (
                <p className="cd-muted">No labels.</p>
            ) : (
                <ul className="cd-chip-row">
                    {labels.map((label) => (
                        <li key={label._id}>
                            <LabelChip label={label} />
                        </li>
                    ))}
                </ul>
            )}

            {open && (
                <div className="cd-panel">
                    <p className="cd-panel-title">Board labels</p>
                    <ul className="cd-pick-list">
                        {boardLabels.map((label) => (
                            <li key={label._id} className="cd-pick-label">
                                <label className="cd-pick">
                                    <input
                                        type="checkbox"
                                        checked={attachedIds.has(label._id)}
                                        onChange={() => toggle(label._id)}
                                        disabled={busyId === label._id}
                                    />
                                    <LabelChip label={label} />
                                </label>
                                <button
                                    type="button"
                                    className="cd-icon-btn"
                                    onClick={() => handleDelete(label._id)}
                                    disabled={busyId === label._id}
                                    aria-label={`Delete label ${label.name || label.color}`}
                                    title="Delete label"
                                >
                                    ✕
                                </button>
                            </li>
                        ))}
                    </ul>

                    <form className="cd-row cd-new-label" onSubmit={handleCreate}>
                        <input
                            type="text"
                            value={newName}
                            onChange={(e) => setNewName(e.target.value)}
                            placeholder="New label name"
                            maxLength={50}
                        />
                        <select value={newColor} onChange={(e) => setNewColor(e.target.value)} aria-label="Label color">
                            {Object.keys(LABEL_COLORS).map((color) => (
                                <option key={color} value={color}>
                                    {color}
                                </option>
                            ))}
                        </select>
                        <span className="cd-swatch" style={{ background: LABEL_COLORS[newColor] }} aria-hidden="true" />
                        <button type="submit" className="cd-btn cd-btn-primary" disabled={creating}>
                            Create
                        </button>
                    </form>
                </div>
            )}

            {error && <p className="cd-error" role="alert">{error}</p>}
        </section>
    );
}

export default CardLabels;
