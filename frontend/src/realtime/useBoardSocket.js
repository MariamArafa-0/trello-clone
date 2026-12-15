import { useEffect, useRef } from "react";
import { subscribeToBoard } from "./socket.js";

// Calls handler(event, payload) for every real-time event of the board while the component is mounted.
export default function useBoardSocket(boardId, handler) {
    const handlerRef = useRef(handler);

    useEffect(() => {
        handlerRef.current = handler;
    });

    useEffect(() => {
        if (!boardId) return undefined;
        return subscribeToBoard(boardId, (event, payload) => handlerRef.current?.(event, payload));
    }, [boardId]);
}
