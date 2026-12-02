import mongoose from "mongoose";

const listSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    position: { type: Number, required: true },
    color: { type: String },
    isArchived: { type: Boolean, default: false },
    board: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Board",
      required: true,
      index: true
    }
  },
  { timestamps: true }
);

const List = mongoose.model("List", listSchema, "Lists");

export default List;