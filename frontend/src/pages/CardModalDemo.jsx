import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import apiRequest from "../services/api.js";
import CardDetailsModal from "../features/cards/CardDetailsModal.jsx";

// TEMPORARY page to try the card modal before the board shows real cards.
// Route: /dev/card/:boardId/:cardId
// Once Member 4's card component exists, it should render <CardDetailsModal /> when a card is clicked.
function CardModalDemo() {
    const { boardId, cardId } = useParams();
    const navigate = useNavigate();

    const [board, setBoard] = useState(null);
    const [error, setError] = useState("");
    const [isOpen, setIsOpen] = useState(true);

    useEffect(() => {
        const load = async () => {
            try {
                const data = await apiRequest(`/boards/${boardId}`);
                setBoard(data.board || data);
            } catch (err) {
                setError(err.message);
            }
        };

        load();
    }, [boardId]);

    if (error) return <p>{error}</p>;
    if (!board) return <p>Loading board...</p>;

    return (
        <div style={{ padding: 24 }}>
            <h2>{board.title}</h2>
            <button type="button" onClick={() => setIsOpen(true)}>
                Open card
            </button>{" "}
            <button type="button" onClick={() => navigate(`/board/${boardId}`)}>
                Back to board
            </button>

            {isOpen && (
                <CardDetailsModal
                    cardId={cardId}
                    boardId={boardId}
                    boardMembers={board.members || []}
                    onClose={() => setIsOpen(false)}
                />
            )}
        </div>
    );
}

export default CardModalDemo;
