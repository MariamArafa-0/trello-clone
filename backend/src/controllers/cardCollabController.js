import Card from "../models/Card.js";
import Label from "../models/Label.js";
import { emitBoardEvent } from "../utils/boardEvents.js";
import {
    HttpError,
    assertValidId,
    getCardForChange,
    getCardForMember,
    sendError
} from "../utils/access.js";

const USER_FIELDS = "fullName username avatarUrl";

const parseIdList = (value, name) => {
    if (value === undefined) return [];
    if (!Array.isArray(value)) {
        throw new HttpError(400, `${name} must be an array of IDs`);
    }
    value.forEach((id) => assertValidId(id, `${name} ID`));
    return value;
};

// GET /api/cards/:id/details  (card with assignees, labels and checklists, for the modal)
export const getCardDetails = async (req, res) => {
    try {
        const { card } = await getCardForMember(req.params.id, req.user._id);
        await card.populate([
            { path: "assignees", select: USER_FIELDS },
            { path: "labels" }
        ]);
        return res.status(200).json({ card });
    } catch (error) {
        return sendError(res, error, "Server error while retrieving card");
    }
};

// PATCH /api/cards/:id/members   body: { add: [userId], remove: [userId] }
export const updateCardMembers = async (req, res) => {
    try {
        const add = parseIdList(req.body?.add, "add");
        const remove = parseIdList(req.body?.remove, "remove");
        if (add.length === 0 && remove.length === 0) {
            throw new HttpError(400, "Provide at least one user in add or remove");
        }

        const { card, board } = await getCardForChange(req.params.id, req.user._id);

        // Integrity rule: only board members can be assigned
        for (const userId of add) {
            const isMember = board.members.some((memberId) => memberId.equals(userId));
            if (!isMember) {
                throw new HttpError(400, "Only board members can be assigned to a card");
            }
        }

        const assignees = new Set(card.assignees.map(String));
        remove.forEach((id) => assignees.delete(id));
        add.forEach((id) => assignees.add(id));

        card.assignees = [...assignees];
        await card.save();
        await card.populate("assignees", USER_FIELDS);
        emitBoardEvent(req, card.board, "card:updated", { cardId: String(card._id), change: "members" });

        return res.status(200).json({
            message: "Card members updated successfully",
            assignees: card.assignees
        });
    } catch (error) {
        return sendError(res, error, "Server error while updating card members");
    }
};

// PATCH /api/cards/:id/labels   body: { add: [labelId], remove: [labelId] }
export const updateCardLabels = async (req, res) => {
    try {
        const add = parseIdList(req.body?.add, "add");
        const remove = parseIdList(req.body?.remove, "remove");
        if (add.length === 0 && remove.length === 0) {
            throw new HttpError(400, "Provide at least one label in add or remove");
        }

        const { card } = await getCardForChange(req.params.id, req.user._id);

        // Integrity rule: every label must belong to the card's board
        if (add.length > 0) {
            const validCount = await Label.countDocuments({
                _id: { $in: add },
                board: card.board
            });
            if (validCount !== new Set(add).size) {
                throw new HttpError(400, "Labels must belong to the same board as the card");
            }
        }

        const labels = new Set(card.labels.map(String));
        remove.forEach((id) => labels.delete(id));
        add.forEach((id) => labels.add(id));

        card.labels = [...labels];
        await card.save();
        await card.populate("labels");
        emitBoardEvent(req, card.board, "card:updated", { cardId: String(card._id), change: "labels" });

        return res.status(200).json({
            message: "Card labels updated successfully",
            labels: card.labels
        });
    } catch (error) {
        return sendError(res, error, "Server error while updating card labels");
    }
};

const parseDate = (value, name) => {
    if (value === null || value === "") return null; // clears the date
    const date = new Date(value);
    if (typeof value !== "string" || Number.isNaN(date.getTime())) {
        throw new HttpError(400, `${name} must be a valid date string or null`);
    }
    return date;
};

// PATCH /api/cards/:id/due-date   body: { dueDate?, startDate?, isComplete? }
// Send null to clear a date. Agree with Member 4 that this route lives here.
export const updateCardDueDate = async (req, res) => {
    try {
        const { dueDate, startDate, isComplete } = req.body ?? {};
        if (dueDate === undefined && startDate === undefined && isComplete === undefined) {
            throw new HttpError(400, "Provide dueDate, startDate or isComplete");
        }

        const { card } = await getCardForChange(req.params.id, req.user._id);

        if (dueDate !== undefined) {
            card.dueDate = parseDate(dueDate, "dueDate") ?? undefined;
        }
        if (startDate !== undefined) {
            card.startDate = parseDate(startDate, "startDate") ?? undefined;
        }
        if (isComplete !== undefined) {
            if (typeof isComplete !== "boolean") {
                throw new HttpError(400, "isComplete must be a boolean");
            }
            card.isComplete = isComplete;
        }
        if (card.startDate && card.dueDate && card.startDate > card.dueDate) {
            throw new HttpError(400, "Start date cannot be after the due date");
        }

        await card.save();
        emitBoardEvent(req, card.board, "card:updated", { cardId: String(card._id), change: "dueDate" });

        return res.status(200).json({
            message: "Card dates updated successfully",
            card: {
                _id: card._id,
                startDate: card.startDate,
                dueDate: card.dueDate,
                isComplete: card.isComplete
            }
        });
    } catch (error) {
        return sendError(res, error, "Server error while updating card dates");
    }
};
