// Adds sample lists, labels and cards to one board, so you can try the card features.
// From the backend folder:  node src/seed/seedBoard.js <boardId>
import dotenv from "dotenv";
import mongoose from "mongoose";
import Board from "../models/Board.js";
import List from "../models/List.js";
import Card from "../models/Card.js";
import Label from "../models/Label.js";

dotenv.config();

const days = (n) => new Date(Date.now() + n * 24 * 60 * 60 * 1000);

const run = async () => {
    const boardId = process.argv[2];
    if (!boardId || !mongoose.isValidObjectId(boardId)) {
        console.log("Usage: node src/seed/seedBoard.js <boardId>");
        return;
    }
    await mongoose.connect(process.env.MONGO_URI);

    const board = await Board.findById(boardId);
    if (!board) return console.log("Board not found.");
    if (await List.exists({ board: board._id })) {
        return console.log("This board already has lists. Nothing was added.");
    }

    const [todo, doing, done] = await List.insertMany(
        ["To Do", "In Progress", "Done"].map((title, i) => ({
            title, position: i + 1, board: board._id
        }))
    );
    const [design, backend, urgent] = await Label.insertMany([
        { name: "Design", color: "purple", board: board._id },
        { name: "Backend", color: "blue", board: board._id },
        { name: "Urgent", color: "red", board: board._id }
    ]);

    const card = (list, position, title, extra = {}) => ({
        list: list._id, position, title, board: board._id, createdBy: board.owner, ...extra
    });

    await Card.insertMany([
        card(todo, 1000, "Write the API documentation", { labels: [backend._id], dueDate: days(5) }),
        card(todo, 2000, "Design the card window", {
            labels: [design._id], cover: { color: "purple" },
            description: "Cover, description and quick actions."
        }),
        card(todo, 3000, "Add real-time updates with Socket.IO"),
        card(doing, 1000, "Drag and drop between lists", {
            labels: [backend._id, urgent._id], dueDate: days(0.5), assignees: [board.owner],
            checklists: [{
                title: "Steps",
                items: [{ text: "Move API", isChecked: true }, { text: "Optimistic UI" }]
            }]
        }),
        card(doing, 2000, "Summarize comments with AI", { dueDate: days(-1) }),
        card(done, 1000, "Login and registration", { isComplete: true, dueDate: days(-3) }),
        card(done, 2000, "Board creation and invites", { isComplete: true })
    ]);

    console.log("Sample lists and cards added to:", board.title);
};

run()
    .catch((error) => console.error("Seed failed:", error.message))
    .finally(() => mongoose.disconnect());
