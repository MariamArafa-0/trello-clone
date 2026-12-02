
import mongoose from "mongoose";

const backgroundSchema = new mongoose.Schema({
    color: {
        type: String,
        default: "#0c66e4"
    },
    imageUrl: {
        type: String,
        default: ""
    }
}, {
    _id: false
});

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
        type: backgroundSchema,
        default: () => ({ color: "#0c66e4" })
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
