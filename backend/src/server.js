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
import { allowOrigin } from "./utils/cors.js";

dotenv.config();
// Optional: set DNS_SERVERS=8.8.8.8,1.1.1.1 in .env only if you get "querySrv ECONNREFUSED"
// when connecting to MongoDB Atlas on your network. It is not needed on most hosts.
if (process.env.DNS_SERVERS) {
    dns.setServers(process.env.DNS_SERVERS.split(",").map((item) => item.trim()).filter(Boolean));
}

const app = express();
const httpServer = http.createServer(app);
initSocket(httpServer, app); // real-time: sockets share the same port

app.use(cors({ origin: allowOrigin }));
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
