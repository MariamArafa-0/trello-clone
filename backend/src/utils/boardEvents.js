// Sends an event to everyone who has the board open (the room is named after the board id).
// The browser that made the change sends its socket id in the X-Socket-Id header, and it is
// skipped, so you do not get a notification about your own action. Your other tabs still do.
// A real-time failure must never make an API request fail, so errors are only logged.
export const emitBoardEvent = (req, boardId, event, payload = {}) => {
    try {
        const io = req.app.get("io");
        if (!io) return;

        const room = String(boardId);
        const origin = req.headers?.["x-socket-id"];

        let target = io.to(room);
        if (typeof origin === "string" && origin) target = target.except(origin);

        target.emit(event, { ...payload, boardId: room, actorId: String(req.user._id) });
    } catch (error) {
        console.error("Real-time event failed:", event, error.message);
    }
};
