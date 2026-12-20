// Real-time layer (Socket.IO).
//
// Rules:
//  - A socket must send a valid login token when it connects.
//  - It can join a board's room only if it is a member of that board (the access rule again).
//  - Clients cannot send events to a room. Only the server broadcasts, through emitBoardEvent.
//  - The room is named after the board id.
import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Board from "../models/Board.js";
import { isBoardMember, isValidId } from "../utils/access.js";

const MAX_ROOMS_PER_SOCKET = 20;

export const roomName = (boardId) => String(boardId);
export const userRoomName = (userId) => `user:${userId}`;

// Browsers allowed to connect. CLIENT_URL is a comma separated list (for deployment).
// Outside production, any localhost port is allowed so Vite can use 5173, 5174, ...
const allowOrigin = (origin, callback) => {
    if (!origin) return callback(null, true); // tools and servers send no Origin header

    const configured = (process.env.CLIENT_URL || "")
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
    const isLocalhost = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
    const allowed = configured.includes(origin) || (isLocalhost && process.env.NODE_ENV !== "production");

    return callback(null, allowed);
};

// Same check as authMiddleware, for sockets
const authenticate = async (socket, next) => {
    try {
        const token = socket.handshake.auth?.token;
        if (!token || typeof token !== "string") return next(new Error("unauthorized"));

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.userId).select("_id");
        if (!user) return next(new Error("unauthorized"));

        socket.data.userId = String(user._id);
        return next();
    } catch {
        return next(new Error("unauthorized"));
    }
};

const registerHandlers = (socket) => {
    socket.join(userRoomName(socket.data.userId));

    // client -> server: socket.emit("board:join", boardId, (answer) => ...)
    socket.on("board:join", async (boardId, ack) => {
        const reply = typeof ack === "function" ? ack : () => {};

        try {
            if (typeof boardId !== "string" || !isValidId(boardId)) {
                return reply({ ok: false, message: "Invalid board ID" });
            }
            if (socket.rooms.size > MAX_ROOMS_PER_SOCKET) {
                return reply({ ok: false, message: "Too many boards open" });
            }

            const board = await Board.findById(boardId).select("owner members");
            if (!board) return reply({ ok: false, message: "Board not found" });
            if (!isBoardMember(board, socket.data.userId)) {
                return reply({ ok: false, message: "You are not allowed to access this board" });
            }

            await socket.join(roomName(boardId));
            return reply({ ok: true });
        } catch (error) {
            console.error("Socket join error:", error.message);
            return reply({ ok: false, message: "Could not join board" });
        }
    });

    socket.on("board:leave", async (boardId, ack) => {
        const reply = typeof ack === "function" ? ack : () => {};
        if (typeof boardId === "string" && isValidId(boardId)) {
            await socket.leave(roomName(boardId));
        }
        reply({ ok: true });
    });
};

export const initSocket = (httpServer, app) => {
    const io = new Server(httpServer, {
        cors: { origin: allowOrigin },
        maxHttpBufferSize: 1e5 // clients only ever send tiny messages
    });

    io.use(authenticate);
    io.on("connection", registerHandlers);

    app.set("io", io); // emitBoardEvent reads it from here
    return io;
};

export const emitToUsers = (req, userIds, event, payload = {}) => {
    try {
        const io = req.app.get("io");
        if (!io) return;

        const rooms = [...new Set(userIds.map((id) => userRoomName(id)))];
        if (rooms.length === 0) return;

        let target = io.to(rooms);
        const origin = req.headers?.["x-socket-id"];
        if (typeof origin === "string" && origin) target = target.except(origin);

        target.emit(event, payload);
    } catch (error) {
        console.error("Real-time user event failed:", event, error.message);
    }
};

// Call when a member is removed: their open pages stop receiving the board's events.
export const removeUserFromBoard = async (app, boardId, userId) => {
    const io = app.get("io");
    if (!io) return;

    const room = roomName(boardId);
    const sockets = await io.in(room).fetchSockets();

    for (const socket of sockets) {
        if (socket.data.userId === String(userId)) {
            socket.emit("board:removed", { boardId: room });
            socket.leave(room);
        }
    }
};

// Call when a board is deleted: everyone is told and the room is emptied.
export const closeBoardRoom = (app, boardId) => {
    const io = app.get("io");
    if (!io) return;

    const room = roomName(boardId);
    io.to(room).emit("board:deleted", { boardId: room });
    io.in(room).socketsLeave(room);
};
