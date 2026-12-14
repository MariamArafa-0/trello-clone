// Real-time hook. Member 2 sets up Socket.IO and calls app.set("io", io).
// Until then this does nothing, so the card API works on its own.
export const emitBoardEvent = (req, boardId, event, payload) => {
    const io = req.app.get("io");
    if (!io) return;
    io.to(String(boardId)).emit(event, { ...payload, actorId: String(req.user._id) });
};
