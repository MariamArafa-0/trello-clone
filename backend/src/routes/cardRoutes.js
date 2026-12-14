import express from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import {
    createCard, getListCards, getBoardCards, searchCards, getArchivedCards, getCard,
    updateCard, moveCard, archiveCard, copyCard, deleteCard
} from "../controllers/cardController.js";

// Mounted at /api. authMiddleware is per route so other /api paths are not affected.
const router = express.Router();

router.post("/lists/:listId/cards", authMiddleware, createCard);
router.get("/lists/:listId/cards", authMiddleware, getListCards);
router.get("/boards/:boardId/cards", authMiddleware, getBoardCards);

router.get("/cards/search", authMiddleware, searchCards); // these two must stay above /cards/:id
router.get("/cards/archived", authMiddleware, getArchivedCards);
router.get("/cards/:id", authMiddleware, getCard);
router.put("/cards/:id", authMiddleware, updateCard);
router.delete("/cards/:id", authMiddleware, deleteCard);
router.patch("/cards/:id/move", authMiddleware, moveCard);
router.patch("/cards/:id/archive", authMiddleware, archiveCard);
router.post("/cards/:id/copy", authMiddleware, copyCard);

export default router;
