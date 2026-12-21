
import { useCallback, useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import apiRequest from "../services/api.js";
import { updateBoard,deleteBoard,toggleStarBoard } from "../services/boardService.js";
import EditBoardModal from "../features/boards/EditBoardModal.jsx";
import BoardLists from "../features/boards/BoardLists.jsx";
import ManageMembersModal from "../features/boards/ManageMembersModal.jsx";
import useBoardSocket from "../realtime/useBoardSocket.js";
import { subscribeToUser, RESYNC_EVENT } from "../realtime/socket.js";
import "./BoardPage.css";

function BoardPage() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [board, setBoard] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [isMembersModalOpen, setIsMembersModalOpen] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState("");

    const [isStarred, setIsStarred] = useState(false);
    const [isUpdatingStar, setIsUpdatingStar] = useState(false);

    const refreshBoard = useCallback(async () => {
        try {
            const data = await apiRequest(`/boards/${id}`);
            const fetchedBoard = data.board || data;
            setBoard(fetchedBoard);
            setIsStarred(fetchedBoard.isStarred ?? false);
        } catch (err) {
            console.error("Failed to refresh board after a realtime update:", err);
        }
    }, [id]);

    useEffect(() => {
        let active = true;

        apiRequest(`/boards/${id}`)
            .then((data) => {
                if (active) {
                    const fetchedBoard = data.board || data;
                    setBoard(fetchedBoard);
                    setIsStarred(fetchedBoard.isStarred ?? false);
                    setError("");
                }
            })
            .catch((err) => {
                if (active) setError(err.message || "Failed to load board");
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [id]);

    useBoardSocket(id, (event) => {
        if (event === "board:updated" || event === RESYNC_EVENT) refreshBoard();
    });

    useEffect(() => subscribeToUser((event, payload) => {
        if (event === "boards:changed" && payload?.boardId === id && payload.change === "starred") {
            refreshBoard();
        }
    }), [id, refreshBoard]);

    const openEditModal = () => {
        setIsEditModalOpen(true);
    };
    const closeEditModal = () => {
        setIsEditModalOpen(false);
    };

    const openMembersModal = () => {
        setIsMembersModalOpen(true);
    };

    const closeMembersModal = () => {
        setIsMembersModalOpen(false);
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

    const handleMembersChange = (updatedMembers) => {
        setBoard((prevBoard) => ({
            ...prevBoard,
            members: updatedMembers
        }));
    };
// Toggle the star status of the board
    const handleToggleStar = async () => {
        if (isUpdatingStar) return;

        setIsUpdatingStar(true);

        try {
            const data = await toggleStarBoard(id);

            setIsStarred(data.isStarred);

            setBoard((prevBoard) => ({
                ...prevBoard,
                isStarred: data.isStarred
            }));

        } catch (err) {
            console.error("Error toggling star:", err);
            setError(err.message || "Failed to update star status");
        } finally {
            setIsUpdatingStar(false);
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
                    <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
                        <path
                            d="M12.5 4.5 7 10l5.5 5.5M7.5 10h10"
                            fill="none"
                            stroke="currentColor"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="1.8"
                        />
                    </svg>
                    <span>Back to Boards</span>
                </button>

                <h1>{board.title}</h1>

                {board.description && (
                    <p>{board.description}</p>
                )}

                <div className="board-header-actions">
                    {/* All board members can edit */}
                    <button
                        type="button"
                        className={`board-star-button ${isStarred ? "starred" : ""}`}
                        onClick={handleToggleStar}
                        disabled={isUpdatingStar}
                        aria-pressed={isStarred}
                        aria-label={isStarred ? "Unstar board" : "Star board"}
                        title={isStarred ? "Unstar board" : "Star board"}
                    >
                        <span className="board-star-icon" aria-hidden="true">
                            {isStarred ? "★" : "☆"}
                        </span>
                    </button>

                    <button
                        className="edit-board-button"
                        onClick={openEditModal}
                    >
                        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                            <path
                                d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z"
                                fill="none"
                                stroke="currentColor"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="1.8"
                            />
                        </svg>
                        Edit Board
                    </button>

                    {/* All board members can view members */}
                    <button
                        className="manage-members-button"
                        onClick={openMembersModal}
                    >
                        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                            <path
                                d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"
                                fill="none"
                                stroke="currentColor"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="1.8"
                            />
                        </svg>
                        Members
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
                            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                                <path
                                    d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth="1.8"
                                />
                            </svg>
                            Delete Board
                        </button>
                    )}
                </div>

            </header>

            <main className="board-content">
                <h2>Board Workspace</h2>
                <BoardLists
                    key={id}
                    boardId={id}
                    members={board.members}
                />
            </main>
            <EditBoardModal
                isOpen={isEditModalOpen}
                onClose={closeEditModal}
                board={board}
                onSave={handleUpdateBoard}
            />
            <ManageMembersModal
                isOpen={isMembersModalOpen}
                onClose={closeMembersModal}
                board={board}
                onMembersChange={handleMembersChange}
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
