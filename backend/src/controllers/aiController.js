import Comment from "../models/Comment.js";
import { HttpError, getCardForMember, sendError } from "../utils/access.js";
import { AIConfigError, AIProviderError, summarizeComments } from "../services/aiService.js";

const MIN_COMMENTS = 2;
const MAX_COMMENTS_SENT = 100;
const COOLDOWN_MS = 5000;

// Stops one user from firing many paid requests for the same card
const lastRequestAt = new Map();

// POST /api/cards/:id/summarize
export const summarizeCard = async (req, res) => {
    try {
        const { card } = await getCardForMember(req.params.id, req.user._id);

        const key = `${req.user._id}:${card._id}`;
        const now = Date.now();
        for (const [k, time] of lastRequestAt) {
            if (now - time > COOLDOWN_MS) lastRequestAt.delete(k);
        }
        if (lastRequestAt.has(key)) {
            throw new HttpError(429, "Please wait a few seconds before summarizing again");
        }

        const total = await Comment.countDocuments({ card: card._id });
        if (total < MIN_COMMENTS) {
            throw new HttpError(400, `Add at least ${MIN_COMMENTS} comments before summarizing`);
        }

        // newest comments first from the database, then back to oldest first
        const newest = await Comment.find({ card: card._id })
            .sort({ createdAt: -1 })
            .limit(MAX_COMMENTS_SENT)
            .populate("author", "fullName");
        const comments = newest.reverse();

        lastRequestAt.set(key, now);
        const { summary, commentsUsed } = await summarizeComments(comments);

        return res.status(200).json({
            summary,
            commentCount: total,
            commentsUsed,
            generatedAt: new Date().toISOString()
        });
    } catch (error) {
        if (error instanceof AIConfigError) {
            console.error("AI is not configured:", error.message);
            return res.status(503).json({ message: "AI summarization is not available right now" });
        }
        if (error instanceof AIProviderError) {
            console.error("AI provider error:", error.message);
            return res.status(502).json({ message: "The AI service could not summarize this thread. Try again later." });
        }
        return sendError(res, error, "Server error while summarizing comments");
    }
};
