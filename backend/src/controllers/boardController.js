
import Board from "../models/Board.js";
import mongoose from "mongoose";
import User from "../models/User.js";
import Card from "../models/Card.js";
import Comment from "../models/Comment.js";
import Label from "../models/Label.js";
import List from "../models/List.js";
import { removeUserFromBoard, closeBoardRoom, emitToUsers } from "../socket/index.js";
import { emitBoardEvent } from "../utils/boardEvents.js";

const notifyBoardChanged = (req, board, change, extraUserIds = []) => {
    emitBoardEvent(req, board._id, "board:updated", { change });
    emitToUsers(
        req,
        [board.owner, ...board.members, ...extraUserIds],
        "boards:changed",
        { boardId: String(board._id), change }
    );
};

//Create a new board
export const createBoard = async (req, res) => {

    try {

        const { title, description, background } = req.body;

        if (typeof title !== "string") {
            return res.status(400).json({
                message: "Board title must be a string"
            });
        }

        if (!title.trim()) {
            return res.status(400).json({
                message: "Board title is required"
            });
        }

        if (description !== undefined && typeof description !== "string") {
            return res.status(400).json({
                message: "Description must be a string"
            });
        }

        if (background !== undefined && (
            !background ||
            typeof background !== "object" ||
            Array.isArray(background) ||
            (background.color !== undefined && typeof background.color !== "string") ||
            (background.imageUrl !== undefined && typeof background.imageUrl !== "string")
        )) {
            return res.status(400).json({
                message: "Background must contain a color and/or image URL as strings"
            });
        }

        const newBoard = await Board.create({

            title: title.trim(),
            description: description || "",
            background: typeof background === "string"
            ? { color: background }
            : background || { color: "#0c66e4" },
            owner: req.user._id,
            members: [req.user._id]

        });

        emitToUsers(req, [req.user._id], "boards:changed", {
            boardId: String(newBoard._id),
            change: "created"
        });

        return res.status(201).json({
            message: "Board created successfully",
            board: newBoard
        });

    } catch (error) {
        if (error.code === 121) {
            console.error(
                "MongoDB rejected board document:",
                JSON.stringify(error.errInfo?.details || {}, null, 2)
            );

            return res.status(400).json({
                message: "MongoDB rejected the board document. Check the backend log for the collection validation details."
            });
        }

        if (error instanceof mongoose.Error.ValidationError) {
            return res.status(400).json({
                message: error.message
            });
        }

        console.error("Create board error:", error);
        return res.status(500).json({
            message: "Server error while creating board"
        });

    }
};


// Get all boards belonging to the logged-in user
export const getMyBoards = async (req, res) => {
    try {
        const userId = req.user._id;

        const boards = await Board.find({
            $or: [
                { owner: userId },
                { members: userId }
            ]
        }).sort({ updatedAt: -1 });

        // Get the IDs of the boards starred by this user
        const starredBoardIds = (req.user.starredBoards || []).map(
            id => id.toString()
        );

        // Add isStarred to each board in the response
        const boardsWithStarStatus = boards.map(board => ({
            ...board.toObject(),
            isStarred: starredBoardIds.includes(board._id.toString())
        }));

        return res.status(200).json({
            message: "Boards retrieved successfully",
            count: boardsWithStarStatus.length,
            boards: boardsWithStarStatus
        });

    } catch (error) {
        console.error("Get boards error:", error);

        return res.status(500).json({
            message: "Server error while retrieving boards"
        });
    }
};

// Get a specific board by ID

export const getBoardById = async (req, res) => {
    try {
        const boardId = req.params.id;
        const userId = req.user._id;

        if (!mongoose.Types.ObjectId.isValid(boardId)) {
            return res.status(400).json({
                message: "Invalid board ID"
            });
        }

        const board = await Board.findById(boardId);

        if (!board) {
            return res.status(404).json({
                message: "Board not found"
            });
        }

        // Check permissions BEFORE populating owner and members.
        const isOwner = board.owner.toString() === userId.toString();

        const isMember = board.members.some(
            memberId => memberId.toString() === userId.toString()
        );

        if (!isOwner && !isMember) {
            return res.status(403).json({
                message: "You are not allowed to access this board"
            });
        }

        // Retrieve the actual user details for the owner and members.
        await board.populate([
            {
                path: "owner",
                select: "fullName username email avatarUrl"
            },
            {
                path: "members",
                select: "fullName username email avatarUrl"
            }
        ]);

        const isStarred = (req.user.starredBoards || []).some(
            id => id.toString() === board._id.toString()
        );

        return res.status(200).json({
            message: "Board retrieved successfully",
            board: {
                ...board.toObject(),
                isStarred,
                isOwner
            }
        });

    } catch (error) {
        console.error("Get board error:", error);

        return res.status(500).json({
            message: "Server error while retrieving board"
        });
    }
};

// Update board information
export const updateBoard = async (req, res) => {
    try {
        const boardId = req.params.id;
        const userId = req.user._id;

        if (!mongoose.Types.ObjectId.isValid(boardId)) {
            return res.status(400).json({
                message: "Invalid board ID"
            });
        }

        const board = await Board.findById(boardId);

        if (!board) {
            return res.status(404).json({
                message: "Board not found"
            });
        }

        const isOwner = board.owner.toString() === userId.toString();

        const isMember = board.members.some(
            memberId => memberId.toString() === userId.toString()
        );

        if (!isOwner && !isMember) {
            return res.status(403).json({
                message: "You are not allowed to update this board"
            });
        }

        // 4. Get the updated information from the request body
        const { title, description, isArchived, background } = req.body;

        // 5. Validate the title if provided
        //only change the title if the client actually provided it.
        //Making PUT endpoint support partial updates too
        if (title !== undefined) {
            if (typeof title !== "string" || !title.trim()) {
                return res.status(400).json({
                    message: "Board title cannot be empty"
                });
            }

            board.title = title.trim();
        }

        // 6. Update description if provided
        if (description !== undefined) {
            if (typeof description !== "string") {
                return res.status(400).json({
                    message: "Description must be a string"
                });
            }

            board.description = description;
        }

        if (isArchived !== undefined) {
            if (typeof isArchived !== "boolean") {
                return res.status(400).json({
                    message: "isArchived must be a boolean"
                });
            }

            board.isArchived = isArchived;
        }
        // Update background if provided
        if (background !== undefined) {
            if (
                !background ||
                typeof background !== "object" ||
                Array.isArray(background) ||
                (background.color !== undefined && typeof background.color !== "string") ||
                (background.imageUrl !== undefined && typeof background.imageUrl !== "string")
            ) {
                return res.status(400).json({
                    message: "Background must contain a color and/or image URL as strings"
                });
            }

            board.background = {
                color: background.color ?? board.background?.color,
                imageUrl: background.imageUrl ?? board.background?.imageUrl
            };
        }

        await board.save();

        notifyBoardChanged(req, board, "updated");

        return res.status(200).json({
            message: "Board updated successfully",
            board
        });

    } catch (error) {
        console.error("Update board error:", error);

        return res.status(500).json({
            message: "Server error while updating board"
        });
    }
};

export const addBoardMember = async (req, res) => {
    try {
        const boardId = req.params.id;
        const userId = req.user._id;
        const { memberId } = req.body;

        if (!mongoose.Types.ObjectId.isValid(boardId)) {
            return res.status(400).json({
                message: "Invalid board ID"
            });
        }

        if (!memberId || !mongoose.Types.ObjectId.isValid(memberId)) {
            return res.status(400).json({
                message: "Valid member ID is required"
            });
        }

        const board = await Board.findById(boardId);

        if (!board) {
            return res.status(404).json({
                message: "Board not found"
            });
        }

        const isOwner =
            board.owner.toString() === userId.toString();

        if (!isOwner) {
            return res.status(403).json({
                message: "Only the board owner can add members"
            });
        }

        const newMember = await User.findById(memberId);

        if (!newMember) {
            return res.status(404).json({
                message: "User to invite was not found"
            });
        }

        const alreadyMember = board.members.some(
            id => id.toString() === memberId.toString()
        );

        if (alreadyMember) {
            return res.status(409).json({
                message: "User is already a board member"
            });
        }

        board.members.push(memberId);

        await board.save();

        notifyBoardChanged(req, board, "member-added");

        return res.status(200).json({
            message: "Member added successfully",
            board
        });

    } catch (error) {
        console.error("Add board member error:", error);

        return res.status(500).json({
            message: "Server error while adding member"
        });
    }
};

export const removeBoardMember = async (req, res) => {
    try {
        const boardId = req.params.id;
        const memberId = req.params.userId;
        const userId = req.user._id;

        if (!mongoose.Types.ObjectId.isValid(boardId)) {
            return res.status(400).json({
                message: "Invalid board ID"
            });
        }

        if (!mongoose.Types.ObjectId.isValid(memberId)) {
            return res.status(400).json({
                message: "Invalid member ID"
            });
        }

        const board = await Board.findById(boardId);

        if (!board) {
            return res.status(404).json({
                message: "Board not found"
            });
        }

        const isOwner =
            board.owner.toString() === userId.toString();

        if (!isOwner) {
            return res.status(403).json({
                message: "Only the board owner can remove members"
            });
        }

        if (board.owner.toString() === memberId.toString()) {
            return res.status(400).json({
                message: "The board owner cannot be removed"
            });
        }

        const isMember = board.members.some(
            id => id.toString() === memberId.toString()
        );

        if (!isMember) {
            return res.status(404).json({
                message: "User is not a member of this board"
            });
        }

        board.members = board.members.filter(
            id => id.toString() !== memberId.toString()
        );

        await board.save();
        // Remove the member from every card they were assigned to on this board
        await Card.updateMany(
            { board: boardId, assignees: memberId },
            { $pull: { assignees: memberId } }
        );
        // Remove the board from the member's starred boards
        await User.findByIdAndUpdate(memberId, {
            $pull: { starredBoards: boardId }
        });
        // Kick their open pages out of the board's realtime room
        await removeUserFromBoard(req.app, boardId, memberId);
        notifyBoardChanged(req, board, "member-removed", [memberId]);

        return res.status(200).json({
            message: "Member removed successfully",
            board
        });

    } catch (error) {
        console.error("Remove board member error:", error);

        return res.status(500).json({
            message: "Server error while removing member"
        });
    }
};

export const toggleStarBoard = async (req, res) => {
    try {
        const boardId = req.params.id;
        const userId = req.user._id;

        if (!mongoose.Types.ObjectId.isValid(boardId)) {
            return res.status(400).json({
                message: "Invalid board ID"
            });
        }

        const board = await Board.findById(boardId);

        if (!board) {
            return res.status(404).json({
                message: "Board not found"
            });
        }

        const isOwner =
            board.owner.toString() === userId.toString();

        const isMember = board.members.some(
            id => id.toString() === userId.toString()
        );

        if (!isOwner && !isMember) {
            return res.status(403).json({
                message: "You are not allowed to access this board"
            });
        }

        const isStarred = await User.exists({
            _id: userId,
            starredBoards: boardId
        });

        if (isStarred) {
            await User.findByIdAndUpdate(userId, {
                $pull: {
                    starredBoards: boardId
                }
            });
        } else {
            await User.findByIdAndUpdate(userId, {
                $addToSet: {
                    starredBoards: boardId
                }
            });
        }

        emitToUsers(req, [userId], "boards:changed", {
            boardId: String(boardId),
            change: "starred"
        });

        return res.status(200).json({
            message: isStarred
                ? "Board unstarred successfully"
                : "Board starred successfully",

            isStarred: !isStarred
        });

    } catch (error) {
        console.error("Toggle star error:", error);

        return res.status(500).json({
            message: "Server error while toggling star"
        });
    }
};


export const deleteBoard = async (req, res) => {
    try {
        const boardId = req.params.id;
        const userId = req.user._id;

        if (!mongoose.Types.ObjectId.isValid(boardId)) {
            return res.status(400).json({
                message: "Invalid board ID"
            });
        }

        const board = await Board.findById(boardId);

        if (!board) {
            return res.status(404).json({
                message: "Board not found"
            });
        }

        const isOwner =
            board.owner.toString() === userId.toString();

        if (!isOwner) {
            return res.status(403).json({
                message: "Only the board owner can delete this board"
            });
        }

        
        // Delete everything that belongs to the board first,
        // so nothing is left orphaned in the database
        await Comment.deleteMany({ board: boardId });
        await Card.deleteMany({ board: boardId });
        await List.deleteMany({ board: boardId });
        await Label.deleteMany({ board: boardId });
        await Board.findByIdAndDelete(boardId);

        await User.updateMany(
            { starredBoards: boardId },
            {
                $pull: {
                    starredBoards: boardId
                }
            }
        );

        // Tell everyone still viewing the board that it is gone
        await closeBoardRoom(req.app, boardId);

        emitToUsers(
            req,
            [board.owner, ...board.members],
            "boards:changed",
            { boardId: String(boardId), change: "deleted" }
        );

        return res.status(200).json({
            message: "Board deleted successfully"
        });

    } catch (error) {
        console.error("Delete board error:", error);

        return res.status(500).json({
            message: "Server error while deleting board"
        });
    }
};

//search boards by title for the logged-in user

export const searchBoards = async (req, res) => {
    try {
        const userId = req.user._id;
        const searchTerm = req.query.q?.trim();

        // Validate the search query
        if (!searchTerm) {
            return res.status(200).json({
                message: "No search term provided",
                count: 0,
                boards: []
            });
        }

        // Escape special regex characters
        const escapedSearchTerm = searchTerm.replace(
            /[.*+?^${}()|[\]\\]/g,
            "\\$&"
        );

        // Search only boards the user owns or is a member of
        const boards = await Board.find({
            $and: [
                {
                    $or: [
                        { owner: userId },
                        { members: userId }
                    ]
                },
                {
                    title: {
                        $regex: escapedSearchTerm,
                        $options: "i"
                    }
                }
            ]
        }).sort({ updatedAt: -1 });

        return res.status(200).json({
            message: "Boards retrieved successfully",
            count: boards.length,
            boards
        });

    } catch (error) {
        console.error("Search boards error:", error);

        return res.status(500).json({
            message: "Server error while searching boards"
        });
    }
};
