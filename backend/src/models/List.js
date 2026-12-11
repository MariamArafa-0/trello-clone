import mongoose from "mongoose";

const listSchema = new mongoose.Schema({
    title: { type: String, required: true, trim: true },
    position: { type: Number, required: true },
    color: String,
    isArchived: { type: Boolean, default: false },
    board: { type: mongoose.Schema.Types.ObjectId, ref: "Board", required: true },
    wipLimit: { type: Number, min: 1, default: null, validate: value => value == null || Number.isSafeInteger(value) }
}, { timestamps: true });

listSchema.index({ board: 1, isArchived: 1, position: 1 });
export default mongoose.model("List", listSchema, "Lists");
