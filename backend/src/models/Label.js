import mongoose from "mongoose";

export const LABEL_COLORS = [
    "green", "yellow", "orange", "red", "purple",
    "blue", "sky", "lime", "pink", "black"
];

const labelSchema = new mongoose.Schema({
    name: {
        type: String,
        trim: true,
        default: "",
        maxlength: 50
    },
    color: {
        type: String,
        enum: LABEL_COLORS,
        required: true
    },
    board: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Board",
        required: true
    }
}, { timestamps: true });

labelSchema.index({ board: 1 });

const Label = mongoose.model("Label", labelSchema, "Label");
export default Label;
