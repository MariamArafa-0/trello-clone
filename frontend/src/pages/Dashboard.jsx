import { useState } from "react";
import useBoards from "../hooks/useBoards.js";
import BoardCard from "../features/boards/BoardCard.jsx";
import CreateBoardModal from "../features/boards/CreateBoardModal.jsx";
import WorkspaceArchiveButton from "../features/boards/WorkspaceArchiveButton.jsx";
import "./Dashboard.css";
function Dashboard() {

    const { boards, loading, error, isCreating, addBoard } = useBoards();
    //hander for opening the create board modal
    const [isModalOpen, setIsModalOpen] = useState(false);
    const openModal = () => {
    setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
    };
    const handleCreateBoard = async (newBoard) => {
    const success = await addBoard(newBoard);

    if (success) {
        closeModal();
        }
    };

    if (loading) {
        return <p>Loading boards...</p>;
    }


    return (
        <div className="dashboard">

            <div className="dashboard-content">
                <div className="dashboard-header">
                    <div className="dashboard-intro">
                        <h1>Your boards</h1>
                    </div>

                    <div className="dashboard-header-actions">
                        <WorkspaceArchiveButton />
                    <button
                        type="button"
                        className="create-board-button"
                        onClick={openModal}
                    >
                        <span className="create-board-icon" aria-hidden="true">+</span>
                        <span>Create board</span>
                    </button>
                    </div>
                </div>
                {error && <p className="error-message">{error}</p>}

                {boards.length === 0 ? (

                    <p className="empty-message">No boards yet. Create one to get started.</p>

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
            </div>
            <CreateBoardModal
                isOpen={isModalOpen}
                onClose={closeModal}
                onCreate={handleCreateBoard}
                isSubmitting={isCreating}
            />

        </div>
    );

}

export default Dashboard;
