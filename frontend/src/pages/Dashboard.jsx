import { useState } from "react";
import useBoards from "../hooks/useBoards.js";
import BoardCard from "../features/boards/BoardCard.jsx";
import CreateBoardModal from "../features/boards/CreateBoardModal.jsx";
import "./Dashboard.css";
function Dashboard() {

    const { boards, loading, error, addBoard } = useBoards();
    //hander for opening the create board modal
    const [isModalOpen, setIsModalOpen] = useState(false);
    const openModal = () => {
    setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
    };
    const handleCreateBoard = (newBoard) => {
    addBoard(newBoard);
    closeModal();
    };

    if (loading) {
        return <p>Loading boards...</p>;
    }

    if (error) {
        return <p>{error}</p>;
    }

    return (
        <div className="dashboard">

            <div className="dashboard-header">
                <h1 style={{ fontSize: "48px" }}>Your Boards</h1>

                <button
                className="create-board-button"
                onClick={openModal}
                >
                + Create Board
                </button>
            </div>

            {boards.length === 0 ? (

                <p>You don't have any boards yet.</p>

            ) : (

                <div className="boards-grid">

                    {boards.map((board) => (
                        <BoardCard
                            key={board._id}
                            board={board}
                        />
                    ))}

                </div>

            )}
            <CreateBoardModal
                isOpen={isModalOpen}
                onClose={closeModal}
                onCreate={handleCreateBoard}
            />

        </div>
    );

}

export default Dashboard;
