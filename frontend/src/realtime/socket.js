// One shared real-time connection for the whole app.
// Pages subscribe to a board and are called when an event for that board arrives.
//
// - The connection is opened when the first board is subscribed and closed when the last one
//   is left, so a logged-out user never keeps a connection with an old identity.
// - Rooms are lost when the connection drops, so every board is joined again on reconnect.
// - The login token is read at each connection attempt, so a new login is picked up.
import { io } from "socket.io-client";

// Set VITE_SOCKET_URL when the API is not on localhost:5000 (deployment)
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";

let socket = null;
let hasConnected = false; // true after the first successful connection, so a later "connect" is a reconnect
const boards = new Map(); // boardId -> Set of listener functions
const userListeners = new Set();

// Sent to a board's listeners after the connection came back and the board room was joined again.
// Events that happened while the browser was offline are lost, so listeners should reload their data.
export const RESYNC_EVENT = "socket:reconnected";

// onJoined runs only when the server accepted the join
const joinBoard = (boardId, onJoined) => {
    socket.emit("board:join", boardId, (answer) => {
<<<<<<< HEAD
        if (!answer?.ok) {
            console.warn("Could not join board room:", answer?.message);
            return;
        }
        onJoined?.();
=======
       if (!answer?.ok) console.warn("Could not join board room:", answer?.message);
>>>>>>> df8371fbc09160da4b7efdcfa399c5c36416e4bc
    });
};

/*const joinBoard = (boardId) => {
    socket.emit("board:join", boardId, (answer) => {
        console.log("Board join response:", boardId, answer);
    });
};*/

const dispatch = (event, payload) => {
    if (event === "boards:changed") {
        userListeners.forEach((listener) => listener(event, payload));
        return;
    }
    if (!payload?.boardId) return; // only board events carry a board id
    boards.get(String(payload.boardId))?.forEach((listener) => listener(event, payload));
};

const getSocket = () => {
    if (!socket) {
        socket = io(SOCKET_URL, {
            autoConnect: false,
            auth: (callback) => callback({ token: localStorage.getItem("token") })
        });
<<<<<<< HEAD
        socket.on("connect", () => {
            const isReconnect = hasConnected;
            hasConnected = true;
            // Ask for the resync only after the room is joined again, so no event can slip in between.
            boards.forEach((_, boardId) =>
                joinBoard(boardId, isReconnect ? () => dispatch(RESYNC_EVENT, { boardId }) : undefined));
            if (isReconnect) userListeners.forEach((listener) => listener("boards:changed", { change: "reconnected" }));
        });
        socket.on("disconnect", (reason) => {
             //Network drops and server restarts reconnect by themselves. When the server closes the
             //connection on purpose, the client does not retry, so do it here while subscribed.
            if (reason === "io server disconnect" && (boards.size > 0 || userListeners.size > 0)) socket.connect();
        });
=======
        socket.on("connect", () => boards.forEach((_, boardId) => joinBoard(boardId)));
        socket.on("disconnect", (reason) => {
             //Network drops and server restarts reconnect by themselves. When the server closes the
             //connection on purpose, the client does not retry, so do it here while a board is open.
            if (reason === "io server disconnect" && boards.size > 0) socket.connect();
        });
>>>>>>> df8371fbc09160da4b7efdcfa399c5c36416e4bc
       
        socket.onAny(dispatch);
        

    }
    return socket;
};

// Returns a function that stops the subscription.
export const subscribeToBoard = (boardId, listener) => {
    const current = getSocket();

    let listeners = boards.get(boardId);
    if (!listeners) {
        listeners = new Set();
        boards.set(boardId, listeners);
        if (current.connected) joinBoard(boardId);
    }
    listeners.add(listener);
    current.connect(); // does nothing if it is already connected or connecting

    return () => {
        listeners.delete(listener);
        if (listeners.size > 0) return;

        boards.delete(boardId);
        if (current.connected) current.emit("board:leave", boardId);
        if (boards.size === 0 && userListeners.size === 0) {
            hasConnected = false; // a deliberate disconnect is not a dropped connection
            current.disconnect();
        }
    };
};

export const subscribeToUser = (listener) => {
    const current = getSocket();
    userListeners.add(listener);
    current.connect();

    return () => {
        userListeners.delete(listener);
        if (boards.size === 0 && userListeners.size === 0) {
            hasConnected = false;
            current.disconnect();
        }
    };
};

// The api helper sends this, so the server does not notify the browser that made the change.
export const getSocketId = () => (socket?.connected ? socket.id : undefined);
