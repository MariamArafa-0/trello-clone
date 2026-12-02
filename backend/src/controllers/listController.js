import Board from "../models/Board.js";
import List from "../models/List.js";
import mongoose from "mongoose";

export const createList = async (req, res) => {
    try {
        const boardId = req.params.id;
        const title = req.body?.title;

        if (!mongoose.isObjectIdOrHexString(boardId)) {
            return res.status(400).json({ message: "Invalid board ID" });
        }

        if (typeof title !== "string" || !title.trim()) {
            return res.status(400).json({ message: "List title is required" });
        }

        const board = await Board.findOne({
            _id: boardId,
            members: req.user._id,
            isArchived: false
        });

        if (!board) {
            return res.status(404).json({ message: "Board unavailable" });
        }

        const lastList = await List.findOne({
            board: boardId,
            isArchived: false
        }).sort({ position: -1, _id: -1 });

        const position = lastList ? lastList.position + 1 : 1;

        const list = await List.create({
            title: title.trim(),
            position: position,
            board: boardId
        });

        return res.status(201).json({ message: "List created", list });
    } catch (error) {
        console.error("Create list error:", error);
        return res.status(500).json({ message: "Could not create list" });
    }
};