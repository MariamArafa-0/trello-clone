import mongoose from "mongoose";
import { emitBoardEvent } from "../utils/boardEvents.js";
import Board from "../models/Board.js";
import List from "../models/List.js";
import Card from "../models/Card.js";
import Comment from "../models/Comment.js";
import { assertValidId, getBoardForMember, HttpError, sendError } from "../utils/access.js";

function cleanTitle(title) {
    if (typeof title !== "string" || !title.trim()) {
        throw new HttpError(400, "List title is required");
    }
    return title.trim();
}

// Shared optional-field validation for both create and edit.
function applyListOptions(list, body) {
    if (Object.hasOwn(body, "color")) {
        if (body.color !== null && (typeof body.color !== "string" || !/^#[0-9a-f]{6}$/i.test(body.color))) {
            throw new HttpError(400, "Color must be a six-digit hex value or null");
        }
        list.color = body.color;
    }
    if (Object.hasOwn(body, "wipLimit")) {
        const limit = body.wipLimit;
        if (limit !== null && (!Number.isSafeInteger(limit) || limit < 1)) {
            throw new HttpError(400, "Enter a positive whole number or clear the limit");
        }
        list.wipLimit = limit;
    }
}

const activeLists = board => ({ board, isArchived: false });
const order = { position: 1, _id: 1 };

export async function getLists(req, res) {
    try {
        const board = await getBoardForMember(req.params.id, req.user._id);
        if (board.isArchived) throw new HttpError(409, "Board is archived");

        const lists = await List.find(activeLists(board._id)).sort(order).lean();
        const cards = await Card.find({
            board: board._id, list: { $in: lists.map(list => list._id) }, isArchived: false
        }).select("title list isComplete position").sort(order).lean();

        const byList = new Map(lists.map(list => [String(list._id), []]));
        for (const card of cards) byList.get(String(card.list)).push(card);
        for (const list of lists) list.cards = byList.get(String(list._id));
        res.json({ lists });
    } catch (error) {
        sendError(res, error, "Could not load lists");
    }
}

// Serialize writes on the same board and broadcast successful changes
// to every other member currently subscribed to that board.
function writeList(action, status = 200, archived = false) {
    return async (req, res) => {
        try {
            const { id, listId } = req.params;

            assertValidId(id, "board ID");
            if (listId) assertValidId(listId, "list ID");

            const result = await mongoose.connection.transaction(async session => {
                const board = await Board.findOneAndUpdate({
                    _id: id,
                    isArchived: false,
                    $or: [
                        { members: req.user._id },
                        { owner: req.user._id }
                    ]
                }, {
                    $inc: { __v: 1 }
                }, {
                    session,
                    timestamps: false
                });

                if (!board) throw new HttpError(404, "Board unavailable");

                const list = listId
                    ? await List.findOne({
                        board: id,
                        _id: listId,
                        ...(archived === null ? {} : { isArchived: archived })
                    }).session(session)
                    : null;

                if (listId && !list) {
                    throw new HttpError(404, "List unavailable");
                }

                return action({
                    boardId: id,
                    list,
                    body: req.body ?? {},
                    session
                });
            });

            // Broadcast only after the database transaction succeeds.
            const changedListId = result?.list?._id ?? result?.deletedId ?? listId;

            emitBoardEvent(req, id, "list:changed", {
                ...(changedListId ? { listId: String(changedListId) } : {})
            });

            res.status(status).json(result);

        } catch (error) {
            sendError(res, error, "Could not save list changes");
        }
    };
}
export const createList = writeList(async ({ boardId, body, session }) => {
    const title = cleanTitle(body.title);
    const last = await List.findOne(activeLists(boardId))
        .sort({ position: -1, _id: -1 }).session(session);
    const list = new List({ board: boardId, title, position: last ? last.position + 1 : 1 });
    applyListOptions(list, body);
    await list.save({ session });
    return { list };
}, 201);

export const updateList = writeList(async ({ list, body, session }) => {
    if (!Object.hasOwn(body, "title") && !Object.hasOwn(body, "wipLimit") && !Object.hasOwn(body, "color")) {
        throw new HttpError(400, "Provide a title, color or card limit");
    }
    if (Object.hasOwn(body, "title")) list.title = cleanTitle(body.title);
    applyListOptions(list, body);
    await list.save({ session });
    return { list };
});

export const moveList = writeList(async ({ boardId, list, body, session }) => {
    const { beforeId } = body;
    if (beforeId !== null) assertValidId(beforeId, "destination");
    const others = await List.find({ ...activeLists(boardId), _id: { $ne: list._id } })
        .sort(order).session(session);
    const index = beforeId === null ? others.length : others.findIndex(item => item._id.equals(beforeId));
    if (index < 0) throw new HttpError(409, "Destination changed. Refresh the board.");

    const left = others[index - 1]?.position;
    const right = others[index]?.position;
    let position;
    if (left === undefined) position = right === undefined ? 1 : right - 1;
    else if (right === undefined) position = left + 1;
    else position = (left + right) / 2;

    // After many moves, rounding can leave no space between neighbours.
    if (position === left || position === right || !Number.isFinite(position)) {
        others.splice(index, 0, list);
        await List.bulkWrite(others.map((item, i) => ({
            updateOne: { filter: { _id: item._id }, update: { $set: { position: i + 1 } } }
        })), { session });
        position = index + 1;
    } else {
        list.position = position;
        await list.save({ session });
    }
    return { position };
});

export const deleteList = writeList(async ({ list, boardId, session }) => {
    const filter = { board: boardId, list: list._id };
    const cardIds = await Card.distinct("_id", filter).session(session);
    await Comment.deleteMany({ card: { $in: cardIds } }, { session });
    await Card.deleteMany(filter, { session });
    await list.deleteOne({ session });
    return { deletedId: list._id };
}, 200, null);

// Archive the list only; its cards and comments are preserved unchanged.
export const archiveList = writeList(async ({ list, session }) => {
    list.isArchived = true;
    await list.save({ session });
    return { list };
});

export const restoreList = writeList(async ({ boardId, list, session }) => {
    const last = await List.findOne(activeLists(boardId)).sort({ position: -1, _id: -1 }).session(session);
    list.position = last ? last.position + 1 : 1;
    list.isArchived = false;
    await list.save({ session });
    return { list };
}, 200, true);

export async function getArchivedLists(req, res) {
    try {
        const board = await getBoardForMember(req.params.id, req.user._id);
        const lists = await List.find({ board: board._id, isArchived: true }).sort(order).lean();
        res.json({ lists: lists.map(list => ({ ...list, boardTitle: board.title, boardArchived: board.isArchived })) });
    } catch (error) {
        sendError(res, error, "Could not load archived lists");
    }
}

// Workspace archive: only boards the authenticated user belongs to.
export async function getWorkspaceArchivedLists(req, res) {
    try {
        const boards = await Board.find({ $or: [{ members: req.user._id }, { owner: req.user._id }] })
            .select("title isArchived").lean();
        const byId = new Map(boards.map(board => [String(board._id), board]));
        const lists = await List.find({ board: { $in: boards.map(board => board._id) }, isArchived: true })
            .sort({ updatedAt: -1, _id: 1 }).lean();
        res.json({ lists: lists.map(list => ({ ...list, boardTitle: byId.get(String(list.board)).title,
            boardArchived: byId.get(String(list.board)).isArchived })) });
    } catch (error) {
        sendError(res, error, "Could not load workspace archive");
    }
}
