import Comment from "../models/Comment.js";
import { emitBoardEvent } from "../utils/boardEvents.js";
import {
    HttpError,
    assertValidId,
    getBoardForChange,
    getCardForChange,
    getCardForMember,
    sendError
} from "../utils/access.js";

const AUTHOR_FIELDS = "fullName username avatarUrl";
const MAX_COMMENT_LENGTH = 2000;

const validateText = (text) => {
    if (typeof text !== "string" || !text.trim()) {
        throw new HttpError(400, "Comment text is required");
    }
    if (text.trim().length > MAX_COMMENT_LENGTH) {
        throw new HttpError(400, `Comment cannot exceed ${MAX_COMMENT_LENGTH} characters`);
    }
    return text.trim();
};

// GET /api/cards/:id/comments
export const getComments = async (req, res) => {
    try {
        const { card } = await getCardForMember(req.params.id, req.user._id);

        const comments = await Comment.find({ card: card._id })
            .sort({ createdAt: 1 })
            .populate("author", AUTHOR_FIELDS);

        return res.status(200).json({ count: comments.length, comments });
    } catch (error) {
        return sendError(res, error, "Server error while retrieving comments");
    }
};

// POST /api/cards/:id/comments
export const addComment = async (req, res) => {
    try {
        const { card } = await getCardForChange(req.params.id, req.user._id);
        const text = validateText(req.body?.text);

        const comment = await Comment.create({
            text,
            card: card._id,
            board: card.board, // copied from the card, never from the request body
            author: req.user._id
        });
        await comment.populate("author", AUTHOR_FIELDS);
        emitBoardEvent(req, comment.board, "comment:created", { cardId: String(card._id), commentId: String(comment._id) });

        return res.status(201).json({ message: "Comment added successfully", comment });
    } catch (error) {
        return sendError(res, error, "Server error while adding comment");
    }
};

// Loads a comment the current user is allowed to change (own comment + still a board member)
const getOwnComment = async (commentId, user) => {
    assertValidId(commentId, "comment ID");

    const comment = await Comment.findById(commentId);
    if (!comment) {
        throw new HttpError(404, "Comment not found");
    }
    await getBoardForChange(comment.board, user._id);

    if (!comment.author.equals(user._id)) {
        throw new HttpError(403, "You can only change your own comments");
    }
    return comment;
};

// PUT /api/comments/:id
export const updateComment = async (req, res) => {
    try {
        const comment = await getOwnComment(req.params.id, req.user);

        comment.text = validateText(req.body?.text);
        comment.isEdited = true;
        await comment.save();
        await comment.populate("author", AUTHOR_FIELDS);
        emitBoardEvent(req, comment.board, "comment:updated", { cardId: String(comment.card), commentId: String(comment._id) });

        return res.status(200).json({ message: "Comment updated successfully", comment });
    } catch (error) {
        return sendError(res, error, "Server error while updating comment");
    }
};

// DELETE /api/comments/:id
export const deleteComment = async (req, res) => {
    try {
        const comment = await getOwnComment(req.params.id, req.user);
        await comment.deleteOne();
        emitBoardEvent(req, comment.board, "comment:deleted", { cardId: String(comment.card), commentId: String(comment._id) });

        return res.status(200).json({ message: "Comment deleted successfully" });
    } catch (error) {
        return sendError(res, error, "Server error while deleting comment");
    }
};
