import Board from "../models/Board.js";
import Card from "../models/Card.js";

// An error that carries the HTTP status to send back.
export class HttpError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

export const isValidId = (id) => typeof id === "string" && OBJECT_ID_REGEX.test(id);

export const assertValidId = (id, name = "ID") => {
    if (!isValidId(id)) {
        throw new HttpError(400, `Invalid ${name}`);
    }
};

export const isBoardMember = (board, userId) =>
    board.owner.equals(userId) || board.members.some((memberId) => memberId.equals(userId));

// Loads a board and makes sure the user belongs to it (the access rule).
export const getBoardForMember = async (boardId, userId) => {
    assertValidId(String(boardId), "board ID");

    const board = await Board.findById(boardId);
    if (!board) {
        throw new HttpError(404, "Board not found");
    }
    if (!isBoardMember(board, userId)) {
        throw new HttpError(403, "You are not allowed to access this board");
    }
    return board;
};

// Nothing on an archived board can be changed (reads are still allowed).
export const assertBoardActive = (board) => {
    if (board.isArchived) throw new HttpError(409, "Board is archived. Restore it first.");
};

// Same as getBoardForMember, but for changes: also refuses archived boards.
export const getBoardForChange = async (boardId, userId) => {
    const board = await getBoardForMember(boardId, userId);
    assertBoardActive(board);
    return board;
};

// Loads a card and makes sure the user belongs to the card's board.
// Replace the body with Member 2's requireBoardMember if it is shared later.
export const getCardForMember = async (cardId, userId) => {
    assertValidId(cardId, "card ID");

    const card = await Card.findById(cardId);
    if (!card) {
        throw new HttpError(404, "Card not found");
    }
    const board = await getBoardForMember(card.board, userId);
    return { card, board };
};

// Same as getCardForMember, but for changes: also refuses archived boards.
export const getCardForChange = async (cardId, userId) => {
    const found = await getCardForMember(cardId, userId);
    assertBoardActive(found.board);
    return found;
};

// Sends the right response for an error thrown inside a controller.
export const sendError = (res, error, fallbackMessage = "Server error") => {
    if (error instanceof HttpError) {
        return res.status(error.status).json({ message: error.message });
    }
    if (error?.name === "ValidationError") {
        return res.status(400).json({ message: error.message });
    }
    console.error(fallbackMessage, error);
    return res.status(500).json({ message: fallbackMessage });
};
