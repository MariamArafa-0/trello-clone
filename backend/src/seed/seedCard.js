// Creates test data for Member 5: labels and one card on the FIRST board in the database.
// 1) Create a board in the app first. 2) From the backend folder run: node src/seed/seedCard.js
import dotenv from "dotenv";
import mongoose from "mongoose";
import Board from "../models/Board.js";
import Card from "../models/Card.js";
import Label from "../models/Label.js";

dotenv.config();

const run = async () => {
    await mongoose.connect(process.env.MONGO_URI);

        const boardId = process.argv[2];
    if (!boardId || !mongoose.isValidObjectId(boardId)) {
        console.log("Usage: node src/seed/seedCard.js <boardId>");
        return;
    }

    const board = await Board.findById(boardId);
    if (!board) {
        console.log("Board not found.");
        return;
    }
    
    const labels = await Label.insertMany([
        { name: "Bug", color: "red", board: board._id },
        { name: "Feature", color: "green", board: board._id },
        { name: "Urgent", color: "orange", board: board._id }
    ]);

    const card = await Card.create({
        title: "Seed card for collaboration tests",
        description: "Created by seedCard.js",
        position: 1000,
        list: new mongoose.Types.ObjectId(), // placeholder until Member 3's lists exist
        board: board._id,
        createdBy: board.owner
    });

    console.log("Board id :", board._id.toString());
    console.log("Card id  :", card._id.toString());
    console.log("Label ids:", labels.map((l) => l.name + "=" + l._id.toString()).join(", "));
};

run()
    .catch((error) => console.error("Seed failed:", error.message))
    .finally(() => mongoose.disconnect());
