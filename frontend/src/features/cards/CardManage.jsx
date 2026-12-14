// Member 4's part of the card window: title, description, cover, move, copy, archive, delete.
// CardDetailsModal (Member 5) shows this in place of its plain heading and passes the card to it.
import { useState } from "react";
import Icon from "./icons.jsx";
import { COLORS, cardsOfList } from "./cardUtils.js";

export default function CardManage({ card, lists, cards, actions, onChange, onClose }) {
    const [description, setDescription] = useState(card.description || "");
    const [editing, setEditing] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);

    // Save to the server and keep Member 5's copy of the card in step.
    const save = (changes, local = changes) => {
        const { coverColor, ...fields } = local;
        onChange(coverColor === undefined ? fields : { ...fields, cover: { color: coverColor ?? undefined } });
        actions.editCard(card._id, changes);
    };

    const saveTitle = (event) => {
        const next = event.target.value.trim();
        if (!next) { event.target.value = card.title; return; }
        if (next !== card.title) save({ title: next });
    };

    const saveDescription = () => {
        save({ description: description.trim() });
        setEditing(false);
    };

    const listCards = cardsOfList(cards, card.list);
    const currentIndex = Math.max(0, listCards.findIndex((item) => item._id === card._id));

    // Moving without dragging (handy on phones and with a keyboard).
    const moveTo = (listId, index) => {
        const target = cardsOfList(cards, listId).filter((item) => item._id !== card._id);
        actions.moveCard(card._id, listId, target[index]?._id);
        onChange({ list: listId });
    };

    return (
        <div className="tc-scope tc-manage">
            {card.cover?.color && <div className="tc-modal-cover" style={{ background: COLORS[card.cover.color] }} />}

            <header className="tc-modal-header">
                {/* key: if the saved title changes, the box is rebuilt with the new text */}
                <input key={card.title} className="tc-modal-title" defaultValue={card.title}
                    maxLength={500} aria-label="Card title" onBlur={saveTitle}
                    onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()} />
            </header>

            <div className="tc-section-title">
                <Icon name="text" size={20} />
                <h3>Description</h3>
                {!editing && card.description && (
                    <button type="button" className="tc-secondary" onClick={() => { setDescription(card.description); setEditing(true); }}>Edit</button>
                )}
            </div>
            {editing ? (
                <>
                    <textarea className="tc-description-input" autoFocus rows={5} maxLength={10000}
                        value={description} aria-label="Description"
                        onChange={(event) => setDescription(event.target.value)}
                        onKeyDown={(event) => {
                            if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); setEditing(false); }
                            if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) saveDescription();
                        }} />
                    <div className="tc-form-actions">
                        <button type="button" className="tc-primary" onClick={saveDescription}>Save</button>
                        <button type="button" className="tc-secondary" onClick={() => setEditing(false)}>Cancel</button>
                    </div>
                </>
            ) : card.description ? (
                <p className="tc-description">{card.description}</p>
            ) : (
                <button type="button" className="tc-description-empty" onClick={() => { setDescription(""); setEditing(true); }}>
                    Add a more detailed description…
                </button>
            )}

            <div className="tc-manage-grid">
                <label>
                    List
                    <select value={card.list} onChange={(event) => moveTo(event.target.value, Infinity)}>
                        {lists.map((list) => <option key={list._id} value={list._id}>{list.title}</option>)}
                    </select>
                </label>
                <label>
                    Position
                    <select value={currentIndex} onChange={(event) => moveTo(card.list, Number(event.target.value))}>
                        {listCards.map((item, i) => <option key={item._id} value={i}>{i + 1}</option>)}
                    </select>
                </label>
            </div>

            <h4>Cover</h4>
            <div className="tc-swatches">
                {Object.entries(COLORS).map(([name, hex]) => (
                    <button key={name} type="button" style={{ background: hex }}
                        aria-label={`${name} cover`} aria-pressed={card.cover?.color === name}
                        onClick={() => save({ coverColor: card.cover?.color === name ? null : name })} />
                ))}
            </div>

            <div className="tc-manage-actions">
                <button type="button" className="tc-secondary" onClick={() => actions.copyCard(card._id)}>
                    <Icon name="copy" />Copy
                </button>
                <button type="button" className="tc-secondary"
                    onClick={() => { actions.archiveCard(card._id); onClose(); }}>
                    <Icon name="archive" />Archive
                </button>
                {confirmDelete ? (
                    <span className="tc-confirm" role="alert">
                        Delete this card and its comments?
                        <button type="button" className="tc-danger"
                            onClick={async () => { if (await actions.deleteCard(card._id)) onClose(); }}>
                            Delete card
                        </button>
                        <button type="button" className="tc-secondary" onClick={() => setConfirmDelete(false)}>Keep it</button>
                    </span>
                ) : (
                    <button type="button" className="tc-secondary" onClick={() => setConfirmDelete(true)}>
                        <Icon name="trash" />Delete
                    </button>
                )}
            </div>
        </div>
    );
}
