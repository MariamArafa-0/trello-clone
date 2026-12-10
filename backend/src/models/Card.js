// NOTE: Member 4 owns the Card model. This version follows schema.md exactly so
// Member 5 can work now. If Member 4 already has a Card.js, keep ONE file and make
// sure it still has assignees, labels and checklists exactly as below.
import mongoose from "mongoose";

const checklistItemSchema = new mongoose.Schema({
    text: { type: String, required: true, trim: true, maxlength: 500 },
    isChecked: { type: Boolean, default: false },
    position: { type: Number, default: 0 },
    dueDate: Date
});

const checklistSchema = new mongoose.Schema({
    title: { type: String, trim: true, default: "Checklist", maxlength: 200 },
    position: { type: Number, default: 0 },
    items: [checklistItemSchema]
});

const cardSchema = new mongoose.Schema({
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    position: { type: Number, required: true },
    isComplete: { type: Boolean, default: false },
    startDate: Date,
    dueDate: Date,
    cover: {
        color: String,
        imageUrl: String
    },
    isArchived: { type: Boolean, default: false },
    list: { type: mongoose.Schema.Types.ObjectId, ref: "List", required: true },
    board: { type: mongoose.Schema.Types.ObjectId, ref: "Board", required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    assignees: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    labels: [{ type: mongoose.Schema.Types.ObjectId, ref: "Label" }],
    checklists: [checklistSchema]
}, { timestamps: true });

cardSchema.index({ list: 1, position: 1 });
cardSchema.index({ board: 1 });
cardSchema.index({ title: "text", description: "text" });

const Card = mongoose.model("Card", cardSchema, "Card");
export default Card;
