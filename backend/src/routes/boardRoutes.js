
import express from "express";
import { createBoard, getMyBoards,getBoardById,updateBoard,addBoardMember,removeBoardMember,toggleStarBoard,deleteBoard,searchBoards } from "../controllers/boardController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { createList, getLists } from "../controllers/listController.js";


const router = express.Router();

router.post("/", authMiddleware, createBoard);
router.get("/", authMiddleware, getMyBoards);
router.get("/search", authMiddleware, searchBoards);
router.get("/:id", authMiddleware, getBoardById);
router.put("/:id", authMiddleware, updateBoard);
router.post("/:id/members", authMiddleware, addBoardMember);
router.delete("/:id/members/:userId",authMiddleware,removeBoardMember);
router.patch("/:id/star", authMiddleware, toggleStarBoard);
router.delete("/:id", authMiddleware, deleteBoard);
router.post("/:id/lists", authMiddleware, createList);
router.get("/:id/lists", authMiddleware, getLists);
export default router;
