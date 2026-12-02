
import { useNavigate } from "react-router-dom";
import "./BoardCard.css";

function BoardCard(props) {
    const board = props.board;
    const navigate = useNavigate();

    const handleClick = () => {
        navigate(`/board/${board._id}`);
    };

    return (
        <div
            className="board-card"
            style={{ backgroundColor: board.background?.color || "#0c66e4" }}
            onClick={handleClick}
        >
            <h3>{board.title}</h3>
            <p>{board.description || "No description"}</p>
        </div>
    );
}

export default BoardCard;
