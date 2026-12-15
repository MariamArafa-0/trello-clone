import { useEffect, useRef } from "react";
import useBoardSocket from "./useBoardSocket.js";

const REFRESH_DELAY_MS = 250;

// For the board page.
//  onChange()  is called (at most once per burst of events) when anything on the board changed.
//  onRemoved() is called at once when you were removed from the board or it was deleted.
export default function useBoardRealtime(boardId, { onChange, onRemoved }) {
    const timer = useRef(null);
    const onChangeRef = useRef(onChange);

    useEffect(() => {
        onChangeRef.current = onChange;
    });

    useEffect(() => () => clearTimeout(timer.current), []);

    useBoardSocket(boardId, (event) => {
        if (event === "board:removed" || event === "board:deleted") {
            clearTimeout(timer.current);
            onRemoved?.(event);
            return;
        }

        clearTimeout(timer.current);
        timer.current = setTimeout(() => onChangeRef.current?.(), REFRESH_DELAY_MS);
    });
}
