import Card from "../models/Card.js";
import Label, { LABEL_COLORS } from "../models/Label.js";
import { emitBoardEvent } from "../utils/boardEvents.js";
import {
    HttpError,
    assertValidId,
    getBoardForChange,
    getBoardForMember,
    sendError
} from "../utils/access.js";

const validateName = (name) => {
    if (typeof name !== "string") {
        throw new HttpError(400, "Label name must be a string");
    }
    if (name.trim().length > 50) {
        throw new HttpError(400, "Label name cannot exceed 50 characters");
    }
    return name.trim();
};

const validateColor = (color) => {
    if (!LABEL_COLORS.includes(color)) {
        throw new HttpError(400, `Color must be one of: ${LABEL_COLORS.join(", ")}`);
    }
    return color;
};

// GET /api/boards/:boardId/labels
export const getBoardLabels = async (req, res) => {
    try {
        const board = await getBoardForMember(req.params.boardId, req.user._id);
        const labels = await Label.find({ board: board._id }).sort({ createdAt: 1 });
        return res.status(200).json({ count: labels.length, labels });
    } catch (error) {
        return sendError(res, error, "Server error while retrieving labels");
    }
};

// POST /api/boards/:boardId/labels   body: { name?, color }
export const createLabel = async (req, res) => {
    try {
        const board = await getBoardForChange(req.params.boardId, req.user._id);

        const label = await Label.create({
            name: req.body?.name === undefined ? "" : validateName(req.body.name),
            color: validateColor(req.body?.color),
            board: board._id
        });
        emitBoardEvent(req, board._id, "label:created", { labelId: String(label._id) });

        return res.status(201).json({ message: "Label created successfully", label });
    } catch (error) {
        return sendError(res, error, "Server error while creating label");
    }
};

const getLabelForMember = async (labelId, userId) => {
    assertValidId(labelId, "label ID");

    const label = await Label.findById(labelId);
    if (!label) {
        throw new HttpError(404, "Label not found");
    }
    await getBoardForChange(label.board, userId);
    return label;
};

// PUT /api/labels/:id   body: { name?, color? }
export const updateLabel = async (req, res) => {
    try {
        const { name, color } = req.body ?? {};
        if (name === undefined && color === undefined) {
            throw new HttpError(400, "Provide name or color");
        }

        const label = await getLabelForMember(req.params.id, req.user._id);

        if (name !== undefined) label.name = validateName(name);
        if (color !== undefined) label.color = validateColor(color);
        await label.save();
        emitBoardEvent(req, label.board, "label:updated", { labelId: String(label._id) });

        return res.status(200).json({ message: "Label updated successfully", label });
    } catch (error) {
        return sendError(res, error, "Server error while updating label");
    }
};

// DELETE /api/labels/:id   (also removes it from every card)
export const deleteLabel = async (req, res) => {
    try {
        const label = await getLabelForMember(req.params.id, req.user._id);

        await Card.updateMany(
            { board: label.board, labels: label._id },
            { $pull: { labels: label._id } }
        );
        await label.deleteOne();
        emitBoardEvent(req, label.board, "label:deleted", { labelId: String(label._id) });

        return res.status(200).json({ message: "Label deleted successfully" });
    } catch (error) {
        return sendError(res, error, "Server error while deleting label");
    }
};
