import express from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import {
    getComments, addComment, updateComment, deleteComment
} from "../controllers/commentController.js";
import {
    getCardDetails, updateCardMembers, updateCardLabels, updateCardDueDate
} from "../controllers/cardCollabController.js";
import {
    createChecklist, updateChecklist, deleteChecklist,
    addChecklistItem, updateChecklistItem, deleteChecklistItem
} from "../controllers/checklistController.js";
import {
    getBoardLabels, createLabel, updateLabel, deleteLabel
} from "../controllers/labelController.js";
import { summarizeCard } from "../controllers/aiController.js";

// Mounted at /api. authMiddleware is applied per route so that unrelated
// /api paths are not affected.
const router = express.Router();

// Card details
router.get("/cards/:id/details", authMiddleware, getCardDetails);
router.patch("/cards/:id/members", authMiddleware, updateCardMembers);
router.patch("/cards/:id/labels", authMiddleware, updateCardLabels);
router.patch("/cards/:id/due-date", authMiddleware, updateCardDueDate);

// Comments
router.get("/cards/:id/comments", authMiddleware, getComments);
router.post("/cards/:id/comments", authMiddleware, addComment);
router.put("/comments/:id", authMiddleware, updateComment);
router.delete("/comments/:id", authMiddleware, deleteComment);

// Checklists and items
router.post("/cards/:id/checklists", authMiddleware, createChecklist);
router.put("/checklists/:id", authMiddleware, updateChecklist);
router.delete("/checklists/:id", authMiddleware, deleteChecklist);
router.post("/checklists/:id/items", authMiddleware, addChecklistItem);
router.patch("/checklist-items/:id", authMiddleware, updateChecklistItem);
router.delete("/checklist-items/:id", authMiddleware, deleteChecklistItem);

// Board labels
router.get("/boards/:boardId/labels", authMiddleware, getBoardLabels);
router.post("/boards/:boardId/labels", authMiddleware, createLabel);
router.put("/labels/:id", authMiddleware, updateLabel);
router.delete("/labels/:id", authMiddleware, deleteLabel);

// AI summary of a card's comment thread
router.post("/cards/:id/summarize", authMiddleware, summarizeCard);

export default router;
