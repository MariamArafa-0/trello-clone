
import { useEffect, useState } from "react";
import "./EditBoardModal.css";

function EditBoardModal({ isOpen, onClose, board, onSave }) {
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [background, setBackground] = useState("#7665d9");

    // Load the selected board's current values into the form
    //When the modal opens, we want the form to contain the existing board information, not empty fields.
    //thats why we are using useEffect to set the form state based on the selected board's data.
    //The dependency [board] means the effect runs when the selected board changes.
    useEffect(() => {
        if (board) {
            setTitle(board.title || "");
            setDescription(board.description || "");
            setBackground(board.background?.color || "#7665d9");
        }
    }, [board]);

    const handleSubmit = async (event) => {
        event.preventDefault();

        const updatedData = {
            title,
            description,
            background: {
                color: background
            }
        };

        await onSave(updatedData);
    };

    if (!isOpen) return null;

    return (
        <div className="edit-modal-overlay">
            <div className="edit-modal">

                <div className="edit-modal-header">
                    <h2>Edit Board</h2>

                    <button
                        type="button"
                        className="edit-close-button"
                        onClick={onClose}
                    >
                        &times;
                    </button>
                </div>

                <form onSubmit={handleSubmit}>

                    <label>Board Title</label>
                    <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        required
                    />

                    <label>Description</label>
                    <textarea
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        rows="3"
                    />

                    <label>Background Color</label>
                    <input
                        type="color"
                        value={background}
                        onChange={(e) => setBackground(e.target.value)}
                    />

                    <div className="edit-modal-actions">
                        <button
                            type="button"
                            className="cancel-button"
                            onClick={onClose}
                        >
                            Cancel
                        </button>

                        <button type="submit" className="save-button">
                            Save Changes
                        </button>
                    </div>

                </form>
            </div>
        </div>
    );
}

export default EditBoardModal;
