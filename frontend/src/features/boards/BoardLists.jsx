import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import ListDialog from "./ListDialog.jsx";
import ArchivedItems from "./ArchivedItems.jsx";
import {
    getBoardLists, addBoardList, editBoardList, moveBoardList, deleteBoardList, archiveBoardList
} from "../../services/listService.js";
import CardDetailsModal from "../cards/CardDetailsModal.jsx";
// Member 4 (cards): drag and drop, add a card, search and filters, card management.
import { useNavigate, useSearchParams } from "react-router-dom";
import { DragDropContext } from "@hello-pangea/dnd";
import useBoardCards from "../cards/useBoardCards.js";
import ListCards from "../cards/ListCards.jsx";
import CardToolbar from "../cards/CardToolbar.jsx";
import CardManage from "../cards/CardManage.jsx";
import { cardArchiveAdapter } from "../cards/cardsService.js";
import useBoardRealtime from "../../realtime/useBoardRealtime.js";
import { EMPTY_FILTER, cardsOfList, matchesFilter } from "../cards/cardUtils.js";
import "../cards/cards.css";
import "./BoardLists.css";

const LIST_COLORS = [
    { name: "Blue", value: "#cce0ff" },
    { name: "Green", value: "#cce9d9" },
    { name: "Yellow", value: "#fff1b8" },
    { name: "Orange", value: "#f8dfb6" },
    { name: "Pink", value: "#ffd5e5" },
    { name: "Purple", value: "#eadcff" },
    { name: "Red", value: "#ffd5d2" },
    { name: "Teal", value: "#b7e3eb" },
    { name: "Lime", value: "#dce8aa" },
    { name: "Gray", value: "#e2e5e9" }
];

function readableInk(color) {
    if (!/^#[0-9a-f]{6}$/i.test(color ?? "")) return "#172b4d";
    const rgb = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16) / 255)
        .map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    const luminance = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
    return luminance > 0.179 ? "#111827" : "#ffffff";
}

function ListForm({ list, saving, onSave, onCancel }) {
    const [title, setTitle] = useState(list?.title ?? "");
    const [limit, setLimit] = useState(list?.wipLimit ?? "");
    const [color, setColor] = useState(list?.color || null);

    const wipLimit = limit === "" ? null : Number(limit);
    const validLimit = wipLimit === null || (Number.isSafeInteger(wipLimit) && wipLimit >= 1);

    function submit(event) {
        event.preventDefault();
        if (!title.trim() || saving || !validLimit) return;
        onSave({ title: title.trim(), color, wipLimit });
    }

    return (
        <form className="list-form" onSubmit={submit}
            onKeyDown={event => { if (event.key === "Escape" && !saving) { event.preventDefault(); onCancel(); } }}>
            <input autoFocus aria-label="List name" placeholder="Enter list name…"
                value={title} disabled={saving} onChange={event => setTitle(event.target.value)} />
            <label>Card limit (WIP)
                <input type="number" min="1" step="1" placeholder="No limit"
                    value={limit} disabled={saving} onChange={event => setLimit(event.target.value)} />
            </label>
            <fieldset className="m3-color-field" disabled={saving}>
                <legend>List color</legend>
                <div className="m3-color-palette">
                    {LIST_COLORS.map(option => (
                        <button type="button" key={option.value}
                            className="m3-color-swatch"
                            style={{ "--m3-swatch": option.value }}
                            aria-label={option.name} title={option.name}
                            aria-pressed={color?.toLowerCase() === option.value}
                            onClick={() => setColor(option.value)}>
                            {color?.toLowerCase() === option.value && <span aria-hidden="true">✓</span>}
                        </button>
                    ))}
                </div>
                <button type="button" className="m3-remove-color m3-form-remove"
                    disabled={saving} onClick={() => setColor(null)}>× Remove color</button>
                {color && !LIST_COLORS.some(option => option.value === color.toLowerCase()) && (
                    <span className="m3-existing-color" style={{ "--m3-swatch": color }}>Current custom color: {color}</span>
                )}
            </fieldset>
            <div className="list-actions">
                <button className="list-primary" disabled={saving || !title.trim() || !validLimit}>
                    {saving ? "Saving…" : list ? "Save" : "Add list"}
                </button>
                <button type="button" aria-label="Cancel" disabled={saving} onClick={onCancel}>×</button>
            </div>
        </form>
    );
}

export default function BoardLists({ boardId, members, archiveOpen, onArchiveClose, archiveAdapters }) {
    const [lists, setLists] = useState(null);
    const [editing, setEditing] = useState(null);
    const [menu, setMenu] = useState(null);
    const [deleting, setDeleting] = useState(null);
    const [localArchive, setLocalArchive] = useState(false);
    useEffect(() => {
        if (!menu) return;
        const close = () => setMenu(null);
        const key = e => { if (e.key === "Escape") close(); };
        window.addEventListener("resize", close);
        window.addEventListener("scroll", close, true);
        document.addEventListener("keydown", key);
        return () => { window.removeEventListener("resize", close); window.removeEventListener("scroll", close, true); document.removeEventListener("keydown", key); };
    }, [menu]);
    const [dragPreview, setDragPreview] = useState(null);
    const rowRef = useRef(null);
    const dragRef = useRef(null);
    const frameRef = useRef(null);
    // The open card lives in the address (?card=id): it survives a refresh and can be shared.
    const [params, setParams] = useSearchParams();
    const cardId = params.get("card");
    const setCardId = id => (id ? setParams({ card: id }) : setParams({}, { replace: true }));
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [refresh, setRefresh] = useState(0);
    const cardData = useBoardCards(boardId, refresh);
    const { error: cardError, setError: clearCardError } = cardData;

    useEffect(() => {
        if (!cardError?.includes("is full (card limit:")) return;

        const timer = setTimeout(() => {
            clearCardError("");
        }, 5000);

        return () => clearTimeout(timer);
    }, [cardError, clearCardError]);
    const navigate = useNavigate();
    useBoardRealtime(boardId, {
        onChange: () => setRefresh(value => value + 1),
        onRemoved: () => navigate("/board")
    });
    const [filter, setFilter] = useState(EMPTY_FILTER);
    const visibleCards = listId => cardsOfList(cardData.cards, listId).filter(card => matchesFilter(card, filter));
    const labelsOnBoard = [...new Map(cardData.cards.flatMap(card => card.labels).map(label => [label._id, label])).values()];

    // Called by the drag library when a card is dropped.
    function onCardDragEnd({ source, destination, draggableId }) {
        if (!destination) return; // dropped outside every list
        if (source.droppableId === destination.droppableId && source.index === destination.index) return;
        // With a filter on, some cards are hidden: find the visible card we dropped in front of.
        const others = visibleCards(destination.droppableId).filter(card => card._id !== draggableId);
        cardData.moveCard(draggableId, destination.droppableId, others[destination.index]?._id);
    }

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
            setDeleting(null);
            setRefresh(value => value + 1);
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    }

    async function move(id, index) {
        if (saving || !id || index < 0 || index >= lists.length) return;
        const original = lists;
        const source = original.findIndex(item => item._id === id);
        if (source < 0 || source === index) return;
        const next = original.filter(item => item._id !== id);
        const beforeId = next[index]?._id ?? null;
        next.splice(index, 0, original[source]);
        setLists(next);
        setSaving(true);
        setError("");
        try {
            await moveBoardList(boardId, id, beforeId);
            setRefresh(value => value + 1);
        } catch (err) {
            setLists(original);
            setError(err.message);
            // Reconcile with the server if a response was lost after a successful write.
            setRefresh(value => value + 1);
        } finally {
            setSaving(false);
        }
    }

    function updateDrag() {
        const d = dragRef.current;
        const row = rowRef.current;
        if (!d || !row || !d.started) return;
        const bounds = row.getBoundingClientRect();
        const edge = Math.min(56, bounds.width / 4);
        let speed = 0;
        if (d.x > bounds.right - edge) speed = Math.min(16, (d.x - bounds.right + edge) / 3);
        else if (d.x < bounds.left + edge) speed = -Math.min(16, (bounds.left + edge - d.x) / 3);
        if (speed) row.scrollLeft += speed;
        const scrollDelta = row.scrollLeft - d.scroll;
        const dx = d.x - d.startX + scrollDelta;
        const center = d.slots[d.source].center + dx;
        let target = 0;
        d.slots.forEach((slot, i) => { if (i !== d.source && center > slot.center) target++; });
        d.target = target;
        if (d.lastDx !== dx || d.lastTarget !== target) {
            d.lastDx = dx;
            d.lastTarget = target;
            setDragPreview({ id: d.id, source: d.source, target, dx, slots: d.slots });
        }
        frameRef.current = requestAnimationFrame(updateDrag);
    }

    function startDrag(event, id, index) {
        if (saving || editing || event.button !== 0 || !event.isPrimary || dragRef.current) return;
        const row = rowRef.current;
        if (!row) return;
        const slots = Array.from(row.querySelectorAll(":scope > article[data-list-id]")).map(node => {
            const r = node.getBoundingClientRect();
            return { left: r.left, center: r.left + r.width / 2 };
        });
        if (slots.length !== lists.length) return;
        dragRef.current = { id, source: index, target: index, slots, scroll: row.scrollLeft,
            startX: event.clientX, x: event.clientX, pointer: event.pointerId, started: false };
        event.currentTarget.setPointerCapture(event.pointerId);
        setMenu(null);
    }

    function trackDrag(event) {
        const d = dragRef.current;
        if (!d || d.pointer !== event.pointerId) return;
        d.x = event.clientX;
        if (!d.started && Math.abs(d.x - d.startX) >= 5) {
            d.started = true;
            updateDrag();
        }
    }

    function finishDrag(event, commit) {
        const d = dragRef.current;
        if (!d || d.pointer !== event.pointerId) return;
        dragRef.current = null;
        if (frameRef.current != null) cancelAnimationFrame(frameRef.current);
        frameRef.current = null;
        setDragPreview(null);
        if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
        if (commit && d.started) {
            const center = d.slots[d.source].center + event.clientX - d.startX + (rowRef.current.scrollLeft - d.scroll);
            const target = d.slots.filter((slot, i) => i !== d.source && center > slot.center).length;
            move(d.id, target);
        }
    }

    useEffect(() => () => {
        if (frameRef.current != null) cancelAnimationFrame(frameRef.current);
        dragRef.current = null;
    }, []);

    function displacement(index) {
        if (!dragPreview) return 0;
        const { source, target, slots, dx } = dragPreview;
        if (index === source) return dx;
        const next = source < target && index > source && index <= target ? index - 1
            : source > target && index >= target && index < source ? index + 1 : index;
        return slots[next].left - slots[index].left;
    }

    return (
        <section className="board-lists" aria-label="Board lists">
            {archiveOpen === undefined && <div className="m3-archive-toolbar">
                <button type="button" className="m3-archive-launch" onClick={() => setLocalArchive(true)}>Archived items</button>
            </div>}
            <CardToolbar boardId={boardId} filter={filter} setFilter={setFilter}
                labels={labelsOnBoard} members={members ?? []} />
                        {cardData.error && (
                <div role="alert" className="m3-card-alert">
                    <span className="m3-alert-icon" aria-hidden="true">⚠</span>
                    <span className="m3-alert-message">{cardData.error}</span>
                    <button
                        type="button"
                        onClick={() => cardData.setError("")}
                    >
                        Dismiss
                    </button>
                </div>
            )}
            {error && <div role="alert">{error} <button onClick={() => {
                setError("");
                setRefresh(value => value + 1);
            }}>Reload lists</button></div>}
            {!lists && !error && <p>Loading lists…</p>}
            {lists && <DragDropContext onDragEnd={onCardDragEnd}><div ref={rowRef} className={`list-row${dragPreview ? " m3-dragging" : ""}`}>
                {lists.map((list, index) => {
                    const id = list._id;
                    const count = cardData.loaded ? cardsOfList(cardData.cards, id).length : (list.cards ?? []).length;
                    const shown = visibleCards(id);
                    const over = list.wipLimit != null && count > list.wipLimit;
                    return (
                        <article key={id} data-list-id={id}
                            className={`list-column${over ? " over-limit" : ""}${dragPreview?.id === id ? " m3-list-dragged" : ""}`}
                            style={{ backgroundColor: list.color || undefined, "--m3-list-ink": readableInk(list.color),
                                "--m3-drag-x": `${displacement(index)}px` }}>
                                <div className="list-heading">
                                    <h3 tabIndex={0} aria-label={`${list.title}. Move list with Alt and arrow keys.`}
                                        title="Drag to move list (Alt + arrow keys also work)"
                                        onPointerDown={event => startDrag(event, id, index)}
                                        onPointerMove={trackDrag}
                                        onPointerUp={event => finishDrag(event, true)}
                                        onPointerCancel={event => finishDrag(event, false)}
                                        onLostPointerCapture={event => finishDrag(event, false)}
                                        onKeyDown={event => {
                                            if (!event.altKey || !["ArrowLeft", "ArrowRight"].includes(event.key) || saving || editing || dragPreview) return;
                                            event.preventDefault();
                                            move(id, index + (event.key === "ArrowLeft" ? -1 : 1));
                                        }}>{list.title}</h3>
                                    <span>{count}{list.wipLimit != null && ` / ${list.wipLimit}`}</span>
                                    <button aria-label={`Actions for ${list.title}`} aria-expanded={menu?.id === id}
                                        disabled={saving || !!editing || !!dragPreview}
                                        onClick={e => { const r = e.currentTarget.getBoundingClientRect(); setMenu(menu?.id === id ? null : { id, top: Math.max(8, Math.min(r.bottom + 6, window.innerHeight - 360)), left: Math.max(8, Math.min(r.right - 280, window.innerWidth - 288)) }); }}>•••</button>
                                </div>
                            {over && <p className="list-warning">Over card limit</p>}
                            <ListCards list={list} cards={shown} hiddenCount={count - shown.length}
                                onOpen={setCardId} actions={cardData} />
                        </article>
                    );
                })}
                {editing === "new" ? (
                    <div className="list-column">
                        <ListForm saving={saving} onCancel={cancel}
                            onSave={changes => save(() => addBoardList(boardId, changes))} />
                    </div>
                ) : (
                    <button className="list-add" disabled={saving || !!editing || !!dragPreview}
                        onClick={() => { setMenu(null); setEditing("new"); }}>
                        + Add list
                    </button>
                )}
            </div></DragDropContext>}
            {menu && createPortal(<>
                <div className="m3-menu-scrim" onClick={() => setMenu(null)} />
                <div className="m3-floating-menu" style={{ top: menu.top, left: menu.left }}>
                    <div className="m3-menu-heading"><strong>List actions</strong><button type="button" aria-label="Close list actions" onClick={() => setMenu(null)}>×</button></div>
                    <button onClick={() => { setEditing(menu.id); setMenu(null); }}>Edit list</button>
                    <div className="m3-quick-colors">
                        <strong>Change list color</strong>
                        <div className="m3-color-palette">
                            {LIST_COLORS.map(option => {
                                const selected = lists.find(l => l._id === menu.id)?.color?.toLowerCase() === option.value;
                                return <button type="button" key={option.value} className="m3-color-swatch"
                                    style={{ "--m3-swatch": option.value }} title={option.name} aria-label={option.name}
                                    aria-pressed={selected} disabled={saving}
                                    onClick={() => { const id = menu.id; setMenu(null); save(() => editBoardList(boardId, id, { color: option.value })); }}>
                                    {selected && <span aria-hidden="true">✓</span>}
                                </button>;
                            })}
                        </div>
                        <button type="button" className="m3-remove-color" disabled={saving}
                            onClick={() => { const id = menu.id; setMenu(null); save(() => editBoardList(boardId, id, { color: null })); }}>× Remove color</button>
                    </div>
                    <button onClick={() => { const id = menu.id; setMenu(null); save(() => archiveBoardList(boardId, id)); }}>Archive list</button>
                    <button className="m3-danger" onClick={() => { setDeleting(lists.find(l => l._id === menu.id)); setMenu(null); }}>Delete list</button>
                </div></>, document.body)}
            {editing && editing !== "new" && lists?.some(l => l._id === editing) &&
                <ListDialog title="Edit list" busy={saving} onClose={cancel}>
                    {error && <p role="alert" className="m3-error">{error}</p>}
                    <ListForm list={lists.find(l => l._id === editing)} saving={saving} onCancel={cancel}
                        onSave={changes => save(() => editBoardList(boardId, editing, changes))} />
                </ListDialog>}
            {deleting && <ListDialog title="Delete list?" busy={saving} onClose={() => { setDeleting(null); setError(""); }}>
                <p>Permanently delete “{deleting.title}” and all its cards and comments? This cannot be undone.</p>
                {error && <p role="alert" className="m3-error">{error}</p>}
                <div className="m3-actions"><button disabled={saving} onClick={() => { setDeleting(null); setError(""); }}>Cancel</button>
                    <button className="m3-danger" disabled={saving} onClick={() => save(() => deleteBoardList(boardId, deleting._id))}>Delete list</button></div>
            </ListDialog>}
            {(archiveOpen ?? localArchive) && <ArchivedItems boardId={boardId} scope="board" adapters={archiveAdapters ?? { cards: cardArchiveAdapter }}
                onClose={onArchiveClose ?? (() => setLocalArchive(false))} onChanged={() => setRefresh(v => v + 1)} />}
            {cardId && <CardDetailsModal cardId={cardId} boardId={boardId} boardMembers={members}
                renderHeader={(card, updateCard) => (
                    <CardManage card={card} lists={lists ?? []} cards={cardData.cards} actions={cardData}
                        onChange={updateCard} onClose={() => { setCardId(null); setRefresh(value => value + 1); }} />
                )}
                onClose={() => { setCardId(null); setRefresh(value => value + 1); }} />}
        </section>
    );
}
