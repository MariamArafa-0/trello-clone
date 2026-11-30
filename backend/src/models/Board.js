
import mongoose from "mongoose";

const boardSchema = new mongoose.Schema({

    title: {
        type: String,
        required: true,
        trim: true
    },

    description: {
        type: String,
        default: ""
    },

    background: {
    type: String,
    default: "#7665d9"
    },
    
    isArchived: {
        type: Boolean,
        default: false
    },

    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    members: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
    }]

}, {
    timestamps: true
});

const Board = mongoose.model("Board", boardSchema, "Board");

export default Board;
