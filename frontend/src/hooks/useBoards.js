import { useState, useEffect, useCallback } from "react";
import { getBoards, createBoard } from "../services/boardService.js";
import { subscribeToUser } from "../realtime/socket.js";

function useBoards() {
    const [boards, setBoards] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [isCreating, setIsCreating] = useState(false);

    const refreshBoards = useCallback(async () => {
        try {
            const data = await getBoards();
            setBoards(data.boards);
        } catch (err) {
            console.error("Failed to refresh boards after a realtime update:", err);
        }
    }, []);

    useEffect(() => {
        let active = true;

        getBoards()
            .then((data) => {
                if (active) {
                    setBoards(data.boards);
                    setError("");
                }
            })
            .catch((err) => {
                if (active) setError(err.message || "Failed to load boards");
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, []);

    useEffect(() => subscribeToUser(refreshBoards), [refreshBoards]);

    // Save a new board in MongoDB
    const addBoard = async (newBoard) => {
        try {
            setError("");
            setIsCreating(true);

            const data = await createBoard(newBoard);

            setBoards((previousBoards) => [
                data.board,
                ...previousBoards
            ]);

            return true;
        } catch (err) {
            setError(err.message || "Failed to create board");
            return false;
        } finally {
            setIsCreating(false);
        }
    };

    return {
        boards,
        loading,
        error,
        isCreating,
        addBoard
    };
}

export default useBoards;