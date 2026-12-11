
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import apiRequest from "../services/api.js";
import { updateBoard,deleteBoard } from "../services/boardService.js";
import EditBoardModal from "../features/boards/EditBoardModal.jsx";
import BoardLists from "../features/boards/BoardLists.jsx";
import "./BoardPage.css";

function BoardPage() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [board, setBoard] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState("");

    useEffect(() => {
        const fetchBoard = async () => {
            try {
                setLoading(true);
                setError("");

                const data = await apiRequest(`/boards/${id}`);

                setBoard(data.board || data);
            } catch (err) {
                setError(err.message || "Failed to load board");
            } finally {
                setLoading(false);
            }
        };

        fetchBoard();
    }, [id]);
    const openEditModal = () => {
    setIsEditModalOpen(true);
    };
    const closeEditModal = () => {
    setIsEditModalOpen(false);
    };
    const closeDeleteModal = () => {
        if (isDeleting) {
            return;
        }

        setIsDeleteModalOpen(false);
        setDeleteError("");
    };

    useEffect(() => {
        if (!isDeleteModalOpen) {
            return;
        }

        const handleKeyDown = (event) => {
            if (event.key === "Escape" && !isDeleting) {
                setIsDeleteModalOpen(false);
                setDeleteError("");
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isDeleteModalOpen, isDeleting]);

    // Save the updated board
    const handleUpdateBoard = async (updatedData) => {
        try {
            setError("");

            const data = await updateBoard(id, updatedData);

            setBoard(data.board || data.updatedBoard || data);

            setIsEditModalOpen(false);

        } catch (err) {
            setError(err.message || "Failed to update board");
        }
    };
    const handleDeleteBoard = async () => {
        if (isDeleting) {
            return;
        }

        setIsDeleting(true);
        setDeleteError("");

        try {
            await deleteBoard(id);
            navigate("/board");
        } catch (err) {
            setDeleteError(err.message || "Failed to delete board");
        } finally {
            setIsDeleting(false);
        }
    };

    if (loading) {
        return <p>Loading board...</p>;
    }

    if (error && !board) {
        return (
            <div className="board-error">
                <p>{error}</p>
                <button onClick={() => navigate("/board")}>
                    Back to Dashboard
                </button>
            </div>
        );
    }

    if (!board) {
        return <p>Board not found.</p>;
    }

    return (
        <div
            className="board-page"
            style={{
                background: board.background?.color || "#0c66e4",
                "--board-background": board.background?.color || "#0c66e4"
            }}
        >
            <header className="board-page-header">
                <button
                    className="back-button"
                    onClick={() => navigate("/board")}
                >
                    ← Back to Boards
                </button>

                <h1>{board.title}</h1>

                {board.description && (
                    <p>{board.description}</p>
                )}

                <div className="board-header-actions">
                    {/* All board members can edit */}
                    <button
                        className="edit-board-button"
                        onClick={openEditModal}
                    >
                        Edit Board
                    </button>

                    {/* Only the owner can delete */}
                    {board.isOwner && (
                        <button
                            className="delete-board-button"
                            onClick={() => {
                                setDeleteError("");
                                setIsDeleteModalOpen(true);
                            }}
                        >
                            Delete Board
                        </button>
                    )}
                </div>

            </header>

            <main className="board-content">
                <h2>Board Workspace</h2>
                <BoardLists key={id} boardId={id} />
            </main>
            <EditBoardModal
                isOpen={isEditModalOpen}
                onClose={closeEditModal}
                board={board}
                onSave={handleUpdateBoard}
            />
            {isDeleteModalOpen && (
                <div className="delete-confirmation-overlay">
                    <section
                        className="delete-confirmation-dialog"
                        role="alertdialog"
                        aria-modal="true"
                        aria-labelledby="delete-confirmation-title"
                        aria-describedby="delete-confirmation-description"
                    >
                        <div className="delete-confirmation-icon" aria-hidden="true">!</div>
                        <h2 id="delete-confirmation-title">Delete this board?</h2>
                        <p id="delete-confirmation-description">
                            This will permanently delete <strong>{board.title}</strong> and its contents.
                            This action cannot be undone.
                        </p>
                        {deleteError && (
                            <p className="delete-confirmation-error" role="alert">
                                {deleteError}
                            </p>
                        )}
                        <div className="delete-confirmation-actions">
                            <button
                                type="button"
                                className="delete-cancel-button"
                                onClick={closeDeleteModal}
                                disabled={isDeleting}
                                autoFocus
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                className="delete-confirm-button"
                                onClick={handleDeleteBoard}
                                disabled={isDeleting}
                            >
                                {isDeleting ? "Deleting..." : "Delete board"}
                            </button>
                        </div>
                    </section>
                </div>
            )}
        </div>
    );
}

export default BoardPage;
