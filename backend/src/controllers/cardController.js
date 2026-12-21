import Board from "../models/Board.js";
import Card from "../models/Card.js";
import Comment from "../models/Comment.js";
import List from "../models/List.js";
import "../models/Label.js"; // registers the model that populate("labels") needs
import {
    HttpError,
    assertBoardActive,
    assertValidId,
    getBoardForMember,
    getCardForChange,
    getCardForMember,
    sendError
} from "../utils/access.js";
import { POSITION_GAP, positionForIndex } from "../utils/position.js";
import { emitBoardEvent } from "../utils/boardEvents.js";

const MAX_TITLE = 500;
const MAX_DESCRIPTION = 10000;
export const COVER_COLORS = [
    "green", "yellow", "orange", "red", "purple",
    "blue", "sky", "lime", "pink", "black"
];

const POPULATE = [
    { path: "assignees", select: "fullName username avatarUrl" },
    { path: "labels" }
];
// _id breaks ties if two cards ever get the same position.
const ORDER = { position: 1, _id: 1 };

/* ---------- helpers ---------- */

const cleanTitle = (value) => {
    if (typeof value !== "string" || !value.trim()) {
        throw new HttpError(400, "Card title is required");
    }
    if (value.trim().length > MAX_TITLE) {
        throw new HttpError(400, `Card title cannot exceed ${MAX_TITLE} characters`);
    }
    return value.trim();
};

// Loads a list and makes sure the user belongs to the list's board.
const getListForMember = async (listId, userId) => {
    assertValidId(String(listId), "list ID");

    const list = await List.findById(listId);
    if (!list) throw new HttpError(404, "List not found");

    const board = await getBoardForMember(list.board, userId);
    assertBoardActive(board);
    return list;
};

// A list with a card limit (WIP) refuses new cards once it is full.
// Only active (non-archived) cards count, like the number shown on the list.
const assertListHasRoom = async (list) => {
    if (list.wipLimit == null) return;
    const count = await Card.countDocuments({ list: list._id, isArchived: false });
    if (count >= list.wipLimit) {
        throw new HttpError(409, `"${list.title}" is full (card limit: ${list.wipLimit})`);
    }
};

// Position that puts a card at the bottom of a list.
const bottomPosition = async (listId) => {
    const last = await Card.findOne({ list: listId, isArchived: false })
        .sort({ position: -1 })
        .select("position");
    return (last?.position ?? 0) + POSITION_GAP;
};

// Turns card documents into the JSON the frontend expects (adds commentCount).
const serialize = async (cards) => {
    await Card.populate(cards, POPULATE);

    const comments = await Comment.find({ card: { $in: cards.map((c) => c._id) } })
        .select("card")
        .lean();
    const counts = {};
    comments.forEach(({ card }) => {
        counts[card] = (counts[card] || 0) + 1;
    });

    return cards.map((card) => ({ ...card.toObject(), commentCount: counts[card._id] || 0 }));
};

const serializeOne = async (card) => (await serialize([card]))[0];

/* ---------- handlers ---------- */

// POST /api/lists/:listId/cards   body: { title }
export const createCard = async (req, res) => {
    try {
        const list = await getListForMember(req.params.listId, req.user._id);
        if (list.isArchived) throw new HttpError(400, "Cannot add cards to an archived list");
        await assertListHasRoom(list);

        const card = await Card.create({
            title: cleanTitle(req.body?.title),
            position: await bottomPosition(list._id),
            list: list._id,
            board: list.board, // taken from the list, never from the request body
            createdBy: req.user._id
        });

        const data = await serializeOne(card);
        emitBoardEvent(req, card.board, "card:created", { card: data });
        return res.status(201).json({ message: "Card created successfully", card: data });
    } catch (error) {
        return sendError(res, error, "Server error while creating card");
    }
};

// GET /api/lists/:listId/cards
export const getListCards = async (req, res) => {
    try {
        const list = await getListForMember(req.params.listId, req.user._id);
        const cards = await Card.find({ list: list._id, isArchived: false }).sort(ORDER);
        return res.status(200).json({ cards: await serialize(cards) });
    } catch (error) {
        return sendError(res, error, "Server error while retrieving cards");
    }
};

// GET /api/boards/:boardId/cards?archived=true
// One request for the whole board, instead of one request per list.
export const getBoardCards = async (req, res) => {
    try {
        const board = await getBoardForMember(req.params.boardId, req.user._id);
        const isArchived = req.query.archived === "true";
        const cards = await Card.find({ board: board._id, isArchived }).sort(ORDER);
        return res.status(200).json({ cards: await serialize(cards) });
    } catch (error) {
        return sendError(res, error, "Server error while retrieving cards");
    }
};

// GET /api/cards/search?q=text   (only boards the user belongs to)
export const searchCards = async (req, res) => {
    try {
        const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
        if (!q) return res.status(200).json({ cards: [] });

        const boards = await Board.find({
            $or: [{ owner: req.user._id }, { members: req.user._id }]
        }).select("_id");

        // Escape regex characters so the text is searched literally.
        const pattern = new RegExp(q.slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");

        const cards = await Card.find({
            board: { $in: boards.map((b) => b._id) },
            isArchived: false,
            $or: [{ title: pattern }, { description: pattern }]
        })
            .sort({ updatedAt: -1 })
            .limit(20)
            .select("title list board")
            .populate("board", "title")
            .populate("list", "title");

        return res.status(200).json({ cards });
    } catch (error) {
        return sendError(res, error, "Server error while searching cards");
    }
};

// GET /api/cards/archived?boardId=...   (without boardId: every board you belong to)
export const getArchivedCards = async (req, res) => {
    try {
        let boards;
        if (req.query.boardId) {
            boards = [await getBoardForMember(req.query.boardId, req.user._id)];
        } else {
            boards = await Board.find({
                $or: [{ owner: req.user._id }, { members: req.user._id }]
            }).select("title isArchived");
        }
        const byId = new Map(boards.map((board) => [String(board._id), board]));

        const cards = await Card.find({ board: { $in: [...byId.keys()] }, isArchived: true })
            .sort({ updatedAt: -1 })
            .select("title board list")
            .populate("list", "title isArchived")
            .lean();

        return res.status(200).json({
            cards: cards.map((card) => ({
                _id: card._id,
                title: card.title,
                board: card.board,
                boardTitle: byId.get(String(card.board)).title,
                boardArchived: byId.get(String(card.board)).isArchived,
                listTitle: card.list?.title,
                listArchived: !card.list || card.list.isArchived
            }))
        });
    } catch (error) {
        return sendError(res, error, "Server error while retrieving archived cards");
    }
};

// GET /api/cards/:id
export const getCard = async (req, res) => {
    try {
        const { card } = await getCardForMember(req.params.id, req.user._id);
        return res.status(200).json({ card: await serializeOne(card) });
    } catch (error) {
        return sendError(res, error, "Server error while retrieving card");
    }
};

// PUT /api/cards/:id   body: { title?, description?, isComplete?, coverColor? }
export const updateCard = async (req, res) => {
    try {
        const { title, description, isComplete, coverColor } = req.body ?? {};
        if ([title, description, isComplete, coverColor].every((v) => v === undefined)) {
            throw new HttpError(400, "Provide title, description, isComplete or coverColor");
        }

        const { card } = await getCardForChange(req.params.id, req.user._id);

        if (title !== undefined) card.title = cleanTitle(title);
        if (description !== undefined) {
            if (typeof description !== "string" || description.length > MAX_DESCRIPTION) {
                throw new HttpError(400, `Description must be text up to ${MAX_DESCRIPTION} characters`);
            }
            card.description = description.trim();
        }
        if (isComplete !== undefined) {
            if (typeof isComplete !== "boolean") {
                throw new HttpError(400, "isComplete must be a boolean");
            }
            card.isComplete = isComplete;
        }
        if (coverColor !== undefined) {
            if (coverColor !== null && !COVER_COLORS.includes(coverColor)) {
                throw new HttpError(400, `coverColor must be null or one of: ${COVER_COLORS.join(", ")}`);
            }
            card.set("cover.color", coverColor ?? undefined);
        }
        await card.save();

        const data = await serializeOne(card);
        emitBoardEvent(req, card.board, "card:updated", { card: data });
        return res.status(200).json({ message: "Card updated successfully", card: data });
    } catch (error) {
        return sendError(res, error, "Server error while updating card");
    }
};

// PATCH /api/cards/:id/move   body: { listId, index? }   (index 0 = top)
export const moveCard = async (req, res) => {
    try {
        const { listId, index } = req.body ?? {};
        if (index !== undefined && (!Number.isInteger(index) || index < 0)) {
            throw new HttpError(400, "index must be a whole number, 0 or more");
        }

        const { card } = await getCardForChange(req.params.id, req.user._id);
        if (card.isArchived) throw new HttpError(400, "Restore the card before moving it");

        const list = await getListForMember(listId, req.user._id);
        if (!list.board.equals(card.board)) {
            throw new HttpError(400, "A card can only move to a list on the same board");
        }
        if (list.isArchived) throw new HttpError(400, "Cannot move a card to an archived list");
        // Reordering inside the same list never adds a card, so only a real change of list is checked.
        if (!card.list.equals(list._id)) await assertListHasRoom(list);

        const siblings = await Card.find({
            list: list._id,
            isArchived: false,
            _id: { $ne: card._id }
        }).sort(ORDER).select("position");

        const target = Math.min(index ?? siblings.length, siblings.length);
        const position = positionForIndex(siblings, target);

        card.list = list._id;
        if (position === null) {
            // No room left between the neighbours: renumber the whole list.
            const ordered = [...siblings];
            ordered.splice(target, 0, card);
            await Card.bulkWrite(ordered.map((item, i) => ({
                updateOne: {
                    filter: { _id: item._id },
                    update: { $set: { position: (i + 1) * POSITION_GAP } }
                }
            })));
            card.position = (target + 1) * POSITION_GAP;
        } else {
            card.position = position;
        }
        await card.save();

        const data = await serializeOne(card);
        emitBoardEvent(req, card.board, "card:moved", { card: data });
        return res.status(200).json({ message: "Card moved successfully", card: data });
    } catch (error) {
        return sendError(res, error, "Server error while moving card");
    }
};

// PATCH /api/cards/:id/archive   body: { isArchived }
export const archiveCard = async (req, res) => {
    try {
        const { isArchived } = req.body ?? {};
        if (typeof isArchived !== "boolean") {
            throw new HttpError(400, "isArchived must be a boolean");
        }

        const { card } = await getCardForChange(req.params.id, req.user._id);

        // A restored card goes to the bottom of its list, so that list must be visible.
        if (card.isArchived && !isArchived) {
            const list = await List.findById(card.list);
            if (!list || list.isArchived) {
                throw new HttpError(409, "Restore the card's list first");
            }
            await assertListHasRoom(list);
            card.position = await bottomPosition(card.list);
        }
        card.isArchived = isArchived;
        await card.save();

        const data = await serializeOne(card);
        emitBoardEvent(req, card.board, "card:archived", { card: data });
        return res.status(200).json({
            message: isArchived ? "Card archived" : "Card restored",
            card: data
        });
    } catch (error) {
        return sendError(res, error, "Server error while archiving card");
    }
};

// POST /api/cards/:id/copy   (comments are not copied)
export const copyCard = async (req, res) => {
    try {
        const { card } = await getCardForChange(req.params.id, req.user._id);
        const source = card.toObject();

        const list = await List.findById(source.list);
        if (!list || list.isArchived) throw new HttpError(400, "Cannot copy a card into an archived list");
        await assertListHasRoom(list);

        const copy = await Card.create({
            title: `${source.title} (copy)`.slice(0, MAX_TITLE),
            description: source.description,
            cover: source.cover,
            startDate: source.startDate,
            dueDate: source.dueDate,
            labels: source.labels,
            assignees: source.assignees,
            // drop the old _ids so MongoDB creates new ones
            checklists: source.checklists.map(({ title, position, items }) => ({
                title,
                position,
                items: items.map(({ _id, ...item }) => item)
            })),
            list: source.list,
            board: source.board,
            createdBy: req.user._id,
            position: await bottomPosition(source.list)
        });

        const data = await serializeOne(copy);
        emitBoardEvent(req, copy.board, "card:created", { card: data });
        return res.status(201).json({ message: "Card copied successfully", card: data });
    } catch (error) {
        return sendError(res, error, "Server error while copying card");
    }
};

// DELETE /api/cards/:id   (also deletes the card's comments)
export const deleteCard = async (req, res) => {
    try {
        const { card } = await getCardForChange(req.params.id, req.user._id);

        await Comment.deleteMany({ card: card._id });
        await card.deleteOne();

        emitBoardEvent(req, card.board, "card:deleted", { cardId: String(card._id) });
        return res.status(200).json({ message: "Card deleted successfully" });
    } catch (error) {
        return sendError(res, error, "Server error while deleting card");
    }
};
