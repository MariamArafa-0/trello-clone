import { useState } from "react";
import { createPortal } from "react-dom";
import { Draggable } from "@hello-pangea/dnd";
import CardBadges from "./CardBadges.jsx";
import Icon from "./icons.jsx";
import { COLORS, inkFor } from "./cardUtils.js";

// One card on the board. Drag it, click it to open, or use the pencil for quick actions.
export default function Card({ card, index, onOpen, actions }) {
    const [menuOpen, setMenuOpen] = useState(false);

    // Run a quick action without also opening the card.
    const quick = (action) => (event) => {
        event.stopPropagation();
        setMenuOpen(false);
        action();
    };

    return (
        <Draggable draggableId={card._id} index={index}>
            {(provided, snapshot) => {
                const element = (
                <div
                    ref={provided.innerRef}
                    {...provided.draggableProps}
                    {...provided.dragHandleProps}
                    className="tc-card-wrap tc-scope"
                    onClick={() => onOpen(card._id)}
                    onKeyDown={(event) => {
                        if (event.key === "Enter" && event.target === event.currentTarget) onOpen(card._id);
                        if (event.key === "Escape") setMenuOpen(false);
                    }}
                    onMouseLeave={() => setMenuOpen(false)}
                >
                    {/* Inner element: the tilt must not fight the library's own transform. */}
                    <article className={`tc-card ${snapshot.isDragging ? "is-dragging" : ""}`}>
                        {card.cover?.color && (
                            <div className="tc-cover" style={{ background: COLORS[card.cover.color] }} />
                        )}
                        <div className="tc-card-body">
                            {card.labels.length > 0 && (
                                <div className="tc-labels">
                                    {card.labels.map((label) => (
                                        <span key={label._id} className="tc-label" title={label.name || label.color}
                                            style={{ background: COLORS[label.color], color: inkFor(COLORS[label.color]) }}>
                                            {label.name}
                                        </span>
                                    ))}
                                </div>
                            )}
                            <div className="tc-title-row">
                                <button
                                    type="button"
                                    className={`tc-check ${card.isComplete ? "is-on" : ""}`}
                                    aria-pressed={card.isComplete}
                                    aria-label={card.isComplete ? "Mark incomplete" : "Mark complete"}
                                    onClick={quick(() => actions.editCard(card._id, { isComplete: !card.isComplete }))}
                                >
                                    ✓
                                </button>
                                <span className="tc-title">{card.title}</span>
                            </div>
                            <CardBadges card={card} />
                        </div>

                        <button type="button" className="tc-edit" aria-label="Quick actions"
                            aria-expanded={menuOpen}
                            onClick={(event) => { event.stopPropagation(); setMenuOpen(!menuOpen); }}>
                            <Icon name="pencil" size={14} />
                        </button>
                        {menuOpen && (
                            <div className="tc-menu">
                                <button type="button" onClick={quick(() => onOpen(card._id))}>
                                    <Icon name="card" />Open card
                                </button>
                                <button type="button" onClick={quick(() => actions.copyCard(card._id))}>
                                    <Icon name="copy" />Copy card
                                </button>
                                <button type="button" onClick={quick(() => actions.archiveCard(card._id))}>
                                    <Icon name="archive" />Archive
                                </button>
                            </div>
                        )}
                    </article>
                </div>
                );
                // While dragging, draw the card on <body>: a parent of the board would otherwise
                // clip it or shift it (the library positions it with position: fixed).
                return snapshot.isDragging ? createPortal(element, document.body) : element;
            }}
        </Draggable>
    );
}
