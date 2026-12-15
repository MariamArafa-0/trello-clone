import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import dns from "node:dns";
import http from "node:http";

import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import boardRoutes from "./routes/boardRoutes.js";
import collaborationRoutes from "./routes/collaborationRoutes.js";
import cardRoutes from "./routes/cardRoutes.js";
import { initSocket } from "./socket/index.js";

dotenv.config();
// Use Google and Cloudflare DNS (fixes "querySrv ECONNREFUSED" on some networks)
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const app = express();
const httpServer = http.createServer(app);
initSocket(httpServer, app); // real-time: sockets share the same port

app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/boards", boardRoutes);
app.use("/api", cardRoutes);
app.use("/api", collaborationRoutes);

app.get("/", (req, res) => {
    res.send("API is running");
});

const port = process.env.PORT || 5000;

const startServer = async () => {
    try {
        await connectDB();
        httpServer.listen(port, () => {
            console.log(`Server is running on port ${port}`);
        });
    } catch (error) {
        console.error("Error connecting to MongoDB:", error.message);
        process.exit(1);
    }
};

startServer();
