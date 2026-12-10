import mongoose from "mongoose";

const commentSchema = new mongoose.Schema({
    text: {
        type: String,
        required: true,
        trim: true,
        maxlength: 2000
    },
    isEdited: {
        type: Boolean,
        default: false
    },
    card: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Card",
        required: true
    },
    // Denormalized copy of card.board. Always set by the server from the card,
    // never taken from the request body.
    board: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Board",
        required: true
    },
    author: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    }
}, { timestamps: true });

commentSchema.index({ card: 1, createdAt: 1 });
commentSchema.index({ board: 1 });

const Comment = mongoose.model("Comment", commentSchema, "Comment");
export default Comment;
