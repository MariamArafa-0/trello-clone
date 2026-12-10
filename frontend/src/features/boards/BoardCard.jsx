
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toggleStarBoard } from "../../services/boardService.js";
import "./BoardCard.css";

function BoardCard(props) {
    const board = props.board;
    const navigate = useNavigate();

    const [isStarred, setIsStarred] = useState(
        board.isStarred ?? false
    );

    const [isUpdating, setIsUpdating] = useState(false);

    // Keep the local state synchronized with the board data
    //synchronizes local state when the prop changes.
    useEffect(() => {
        setIsStarred(board.isStarred ?? false);
    }, [board.isStarred]);

    const handleClick = () => {
        navigate(`/board/${board._id}`);
    };

    const handleToggleStar = async (event) => {
        // Prevent the card's click event from opening BoardPage
        //Stop this click event from travelling to the parent elements.
        event.stopPropagation();

        if (isUpdating) return;

        setIsUpdating(true);

        try {
            const data = await toggleStarBoard(board._id);

            // Use the actual status returned by the backend
            //the backend is responsible for deciding the actual status.
            setIsStarred(data.isStarred);

        } catch (error) {
            console.error("Error toggling star:", error);
        } finally {
            setIsUpdating(false);
        }
    };

    return (
        <div
            className="board-card"
            style={{
                backgroundColor: board.background?.color || "#0c66e4"
            }}
            onClick={handleClick}
        >
            <button
                type="button"
                className={`board-star-button ${isStarred ? "starred" : ""}`}
                onClick={handleToggleStar}
                disabled={isUpdating}
                aria-label={isStarred ? "Unstar board" : "Star board"}
                title={isStarred ? "Unstar board" : "Star board"}
            >
                {isStarred ? "★" : "☆"}
            </button>

            <h3>{board.title}</h3>

            <p>{board.description || "No description"}</p>
        </div>
    );
}

export default BoardCard;
