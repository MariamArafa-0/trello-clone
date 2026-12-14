import { useEffect, useRef, useState } from "react";
import Icon from "./icons.jsx";

// "+ Add a card". Enter saves, Shift+Enter makes a new line, Esc closes.
// Several lines become several cards.
export default function CardForm({ onAdd }) {
    const [open, setOpen] = useState(false);
    const [text, setText] = useState("");
    const [saving, setSaving] = useState(false);
    const input = useRef(null);

    const titles = text.split("\n").map((line) => line.trim()).filter(Boolean);

    useEffect(() => {
        if (open && !saving) {
            input.current.focus();
            input.current.scrollIntoView({ block: "nearest" });
        }
    }, [open, saving]);

    const close = () => { setOpen(false); setText(""); };

    const submit = async (event) => {
        event.preventDefault();
        if (!titles.length || saving) return;

        setSaving(true);
        // One at a time so the cards keep the order you typed.
        for (let i = 0; i < titles.length; i += 1) {
            const created = await onAdd(titles[i]);
            if (!created) {
                setText(titles.slice(i).join("\n")); // keep what was not saved
                setSaving(false);
                return;
            }
        }
        setText("");
        setSaving(false);
    };

    if (!open) {
        return (
            <button type="button" className="tc-add" onClick={() => setOpen(true)}>
                <Icon name="plus" />Add a card
            </button>
        );
    }

    return (
        <form className="tc-form" onSubmit={submit}>
            <textarea
                ref={input}
                value={text}
                rows={3}
                disabled={saving}
                placeholder="Enter a title or paste a list"
                aria-label="Card title"
                onChange={(event) => setText(event.target.value)}
                onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) submit(event);
                    if (event.key === "Escape") close();
                }}
            />
            <div className="tc-form-actions">
                <button type="submit" className="tc-primary" disabled={!titles.length || saving}>
                    {titles.length > 1 ? `Add ${titles.length} cards` : "Add card"}
                </button>
                <button type="button" className="tc-icon-button" onClick={close} aria-label="Cancel">
                    <Icon name="close" size={18} />
                </button>
            </div>
        </form>
    );
}
