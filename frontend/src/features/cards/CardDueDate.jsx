import { useState } from "react";
import { updateCardDates } from "../../services/cardService.js";

// ISO string -> value for <input type="datetime-local"> in the user's time zone
const toInputValue = (iso) => {
    if (!iso) return "";
    const date = new Date(iso);
    const offsetMs = date.getTimezoneOffset() * 60000;
    return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
};

function CardDueDate({ cardId, dueDate, isComplete, onChange }) {
    const [open, setOpen] = useState(false);
    const [value, setValue] = useState(toInputValue(dueDate));
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [now] = useState(() => Date.now());

    const save = async (body) => {
        if (saving) return;

        try {
            setSaving(true);
            setError("");
            const data = await updateCardDates(cardId, body);
            onChange({ dueDate: data.card.dueDate ?? null, isComplete: data.card.isComplete });
            return true;
        } catch (err) {
            setError(err.message);
            return false;
        } finally {
            setSaving(false);
        }
    };

    const handleSave = async () => {
        if (!value) return;
        const ok = await save({ dueDate: new Date(value).toISOString() });
        if (ok) setOpen(false);
    };

    const handleClear = async () => {
        const ok = await save({ dueDate: null });
        if (ok) {
            setValue("");
            setOpen(false);
        }
    };

    const isOverdue = dueDate && !isComplete && new Date(dueDate).getTime() < now;

    return (
        <section className="cd-section">
            <div className="cd-section-head">
                <h3 className="cd-section-title">Due date</h3>
                <button type="button" className="cd-btn" onClick={() => setOpen((v) => !v)}>
                    {open ? "Close" : dueDate ? "Change" : "Set"}
                </button>
            </div>

            {dueDate ? (
                <label className="cd-due">
                    <input
                        type="checkbox"
                        checked={isComplete}
                        onChange={(e) => save({ isComplete: e.target.checked })}
                        disabled={saving}
                    />
                    <span>{new Date(dueDate).toLocaleString()}</span>
                    {isComplete && <span className="cd-badge cd-badge-done">Complete</span>}
                    {isOverdue && <span className="cd-badge cd-badge-overdue">Overdue</span>}
                </label>
            ) : (
                <p className="cd-muted">No due date.</p>
            )}

            {open && (
                <div className="cd-panel">
                    <input
                        type="datetime-local"
                        value={value}
                        onChange={(e) => setValue(e.target.value)}
                        aria-label="Due date and time"
                    />
                    <div className="cd-row">
                        <button
                            type="button"
                            className="cd-btn cd-btn-primary"
                            onClick={handleSave}
                            disabled={saving || !value}
                        >
                            Save
                        </button>
                        {dueDate && (
                            <button type="button" className="cd-btn" onClick={handleClear} disabled={saving}>
                                Remove
                            </button>
                        )}
                    </div>
                </div>
            )}

            {error && <p className="cd-error" role="alert">{error}</p>}
        </section>
    );
}

export default CardDueDate;
