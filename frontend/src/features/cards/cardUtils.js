// Small pure functions: same input gives same output, no requests, easy to test.

import { LABEL_COLORS } from "./labelColors.js";

// Same ten colours as Member 5's label picker.
export const COLORS = LABEL_COLORS;

// Black or white text, whichever is easier to read on this background.
export const inkFor = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? "#172b4d" : "#ffffff";
};

export const EMPTY_FILTER = { text: "", label: "", member: "", due: "" };

export const byPosition = (a, b) => a.position - b.position || a._id.localeCompare(b._id);

export const cardsOfList = (cards, listId) =>
    cards.filter((card) => card.list === listId).sort(byPosition);

// Returns a new array where cardId sits in toListId just before beforeId
// (or at the bottom). Also returns the index the server needs.
export const placeCard = (cards, cardId, toListId, beforeId) => {
    const moved = cards.find((card) => card._id === cardId);
    const target = cardsOfList(cards, toListId).filter((card) => card._id !== cardId);

    let index = target.findIndex((card) => card._id === beforeId);
    if (index === -1) index = target.length;
    target.splice(index, 0, { ...moved, list: toListId });

    // Temporary positions until the server answers.
    const renumbered = target.map((card, i) => ({ ...card, position: (i + 1) * 1000 }));
    const others = cards.filter((card) => card.list !== toListId && card._id !== cardId);
    return { cards: [...others, ...renumbered], index };
};

export const formatDate = (value) =>
    new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric" });

// "complete" | "overdue" | "soon" (within 24 hours) | "later"
export const dueStatus = (card, now = Date.now()) => {
    if (card.isComplete) return "complete";
    const left = new Date(card.dueDate).getTime() - now;
    if (left < 0) return "overdue";
    return left <= 24 * 60 * 60 * 1000 ? "soon" : "later";
};

export const checklistProgress = (card) => {
    const items = (card.checklists || []).flatMap((list) => list.items);
    return { done: items.filter((item) => item.isChecked).length, total: items.length };
};

export const matchesFilter = (card, { text, label, member, due }) => {
    if (text && !`${card.title} ${card.description}`.toLowerCase().includes(text.toLowerCase())) {
        return false;
    }
    if (label && !card.labels.some((item) => item._id === label)) return false;
    if (member && !card.assignees.some((item) => item._id === member)) return false;
    if (due && (!card.dueDate || dueStatus(card) !== due)) return false;
    return true;
};
