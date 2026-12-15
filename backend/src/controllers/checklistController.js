import Card from "../models/Card.js";
import { emitBoardEvent } from "../utils/boardEvents.js";
import {
    HttpError,
    assertValidId,
    getBoardForMember,
    getCardForMember,
    sendError
} from "../utils/access.js";

const nextPosition = (items) =>
    items.length ? Math.max(...items.map((item) => item.position || 0)) + 1000 : 1000;

const cleanText = (value, name, max) => {
    if (typeof value !== "string" || !value.trim()) {
        throw new HttpError(400, `${name} is required`);
    }
    if (value.trim().length > max) {
        throw new HttpError(400, `${name} cannot exceed ${max} characters`);
    }
    return value.trim();
};

// Checklists are embedded in Card, so we find the card that contains the checklist.
const getChecklistContext = async (checklistId, userId) => {
    assertValidId(checklistId, "checklist ID");

    const card = await Card.findOne({ "checklists._id": checklistId });
    if (!card) {
        throw new HttpError(404, "Checklist not found");
    }
    await getBoardForMember(card.board, userId);

    return { card, checklist: card.checklists.id(checklistId) };
};

const getItemContext = async (itemId, userId) => {
    assertValidId(itemId, "checklist item ID");

    const card = await Card.findOne({ "checklists.items._id": itemId });
    if (!card) {
        throw new HttpError(404, "Checklist item not found");
    }
    await getBoardForMember(card.board, userId);

    const checklist = card.checklists.find((list) => list.items.id(itemId));
    return { card, checklist, item: checklist.items.id(itemId) };
};

// POST /api/cards/:id/checklists   body: { title }
export const createChecklist = async (req, res) => {
    try {
        const { card } = await getCardForMember(req.params.id, req.user._id);

        const title = req.body?.title === undefined
            ? "Checklist"
            : cleanText(req.body.title, "Title", 200);

        card.checklists.push({ title, position: nextPosition(card.checklists) });
        await card.save();
        emitBoardEvent(req, card.board, "card:updated", { cardId: String(card._id), change: "checklist" });

        const checklist = card.checklists[card.checklists.length - 1];
        return res.status(201).json({ message: "Checklist created successfully", checklist });
    } catch (error) {
        return sendError(res, error, "Server error while creating checklist");
    }
};

// PUT /api/checklists/:id   body: { title?, position? }
export const updateChecklist = async (req, res) => {
    try {
        const { title, position } = req.body ?? {};
        if (title === undefined && position === undefined) {
            throw new HttpError(400, "Provide title or position");
        }

        const { card, checklist } = await getChecklistContext(req.params.id, req.user._id);

        if (title !== undefined) {
            checklist.title = cleanText(title, "Title", 200);
        }
        if (position !== undefined) {
            if (typeof position !== "number" || !Number.isFinite(position)) {
                throw new HttpError(400, "Position must be a number");
            }
            checklist.position = position;
        }
        await card.save();
        emitBoardEvent(req, card.board, "card:updated", { cardId: String(card._id), change: "checklist" });

        return res.status(200).json({ message: "Checklist updated successfully", checklist });
    } catch (error) {
        return sendError(res, error, "Server error while updating checklist");
    }
};

// DELETE /api/checklists/:id
export const deleteChecklist = async (req, res) => {
    try {
        const { card } = await getChecklistContext(req.params.id, req.user._id);

        card.checklists.pull(req.params.id);
        await card.save();
        emitBoardEvent(req, card.board, "card:updated", { cardId: String(card._id), change: "checklist" });

        return res.status(200).json({ message: "Checklist deleted successfully" });
    } catch (error) {
        return sendError(res, error, "Server error while deleting checklist");
    }
};

// POST /api/checklists/:id/items   body: { text, dueDate? }
export const addChecklistItem = async (req, res) => {
    try {
        const { card, checklist } = await getChecklistContext(req.params.id, req.user._id);

        const text = cleanText(req.body?.text, "Item text", 500);
        const item = { text, position: nextPosition(checklist.items) };

        if (req.body?.dueDate !== undefined && req.body.dueDate !== null) {
            const dueDate = new Date(req.body.dueDate);
            if (Number.isNaN(dueDate.getTime())) {
                throw new HttpError(400, "dueDate must be a valid date");
            }
            item.dueDate = dueDate;
        }

        checklist.items.push(item);
        await card.save();
        emitBoardEvent(req, card.board, "card:updated", { cardId: String(card._id), change: "checklist" });

        const created = checklist.items[checklist.items.length - 1];
        return res.status(201).json({
            message: "Checklist item added successfully",
            item: created,
            checklistId: checklist._id
        });
    } catch (error) {
        return sendError(res, error, "Server error while adding checklist item");
    }
};

// PATCH /api/checklist-items/:id   body: { text?, isChecked?, dueDate?, position? }
export const updateChecklistItem = async (req, res) => {
    try {
        const { text, isChecked, dueDate, position } = req.body ?? {};
        if ([text, isChecked, dueDate, position].every((value) => value === undefined)) {
            throw new HttpError(400, "Provide text, isChecked, dueDate or position");
        }

        const { card, checklist, item } = await getItemContext(req.params.id, req.user._id);

        if (text !== undefined) {
            item.text = cleanText(text, "Item text", 500);
        }
        if (isChecked !== undefined) {
            if (typeof isChecked !== "boolean") {
                throw new HttpError(400, "isChecked must be a boolean");
            }
            item.isChecked = isChecked;
        }
        if (dueDate !== undefined) {
            if (dueDate === null) {
                item.dueDate = undefined;
            } else {
                const parsed = new Date(dueDate);
                if (Number.isNaN(parsed.getTime())) {
                    throw new HttpError(400, "dueDate must be a valid date or null");
                }
                item.dueDate = parsed;
            }
        }
        if (position !== undefined) {
            if (typeof position !== "number" || !Number.isFinite(position)) {
                throw new HttpError(400, "Position must be a number");
            }
            item.position = position;
        }
        await card.save();
        emitBoardEvent(req, card.board, "card:updated", { cardId: String(card._id), change: "checklist" });

        return res.status(200).json({
            message: "Checklist item updated successfully",
            item,
            checklistId: checklist._id
        });
    } catch (error) {
        return sendError(res, error, "Server error while updating checklist item");
    }
};

// DELETE /api/checklist-items/:id
export const deleteChecklistItem = async (req, res) => {
    try {
        const { card, checklist } = await getItemContext(req.params.id, req.user._id);

        checklist.items.pull(req.params.id);
        await card.save();
        emitBoardEvent(req, card.board, "card:updated", { cardId: String(card._id), change: "checklist" });

        return res.status(200).json({ message: "Checklist item deleted successfully" });
    } catch (error) {
        return sendError(res, error, "Server error while deleting checklist item");
    }
};
