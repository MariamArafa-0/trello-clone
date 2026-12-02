import { useState, useEffect } from "react";
import { getBoards, createBoard } from "../services/boardService.js";

function useBoards() {
    const [boards, setBoards] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [isCreating, setIsCreating] = useState(false);

    // Load boards from the backend
    useEffect(() => {
        const fetchBoards = async () => {
            try {
                setLoading(true);
                setError("");

                const data = await getBoards();

                setBoards(data.boards);
            } catch (err) {
                setError(err.message || "Failed to load boards");
            } finally {
                setLoading(false);
            }
        };

        fetchBoards();
    }, []);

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