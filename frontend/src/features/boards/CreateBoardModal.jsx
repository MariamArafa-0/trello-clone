
import { useState } from "react";
import "./CreateBoardModal.css";

function CreateBoardModal(props) {

    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [background, setBackground] = useState("#0c66e4");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (event) => {

        event.preventDefault();

        if (isSubmitting || props.isSubmitting) {
            return;
        }

        const trimmedTitle = title.trim();
        if (!trimmedTitle) {
            return;
        }

        const newBoard = {
            title: trimmedTitle,
            description: description.trim(),
            background: { color: background }
        };

        setIsSubmitting(true);

        try {
            const success = await props.onCreate(newBoard);

            if (success) {
                setTitle("");
                setDescription("");
                setBackground("#0c66e4");
            }
        } finally {
            setIsSubmitting(false);
        }
    };
//Conditional rendering
//So when the Dashboard says the modal is closed, React displays nothing from this component.
//When isOpen becomes true, React continues executing the component and renders the JSX below.
    if (!props.isOpen) {
        return null;
    }

    return (

        <div className="modal-overlay">

            <div className="create-board-modal">

                <div className="modal-header">

                    <h2>Create a Board</h2>

                    <button
                        type="button"
                        className="close-button"
                        onClick={props.onClose}
                    >
                        &times;
                    </button>

                </div>
// when the user clicks the Create Board submit button, React calls handleSubmit.
//The browser passes the event object to that function.
                <form onSubmit={handleSubmit}>

                    <div className="form-group">

                        <label>Board Title</label>

                        <input
                            type="text"
                            placeholder="Enter board title..."
                            value={title}
                            onChange={(event) => setTitle(event.target.value)}
                            required
                        />

                    </div>

                    <div className="form-group">

                        <label>Description</label>

                        <textarea
                            placeholder="What is this board about?"
                            value={description}
                            onChange={(event) => setDescription(event.target.value)}
                        />

                    </div>

                    <div className="form-group">

                        <label>Choose a background</label>

                        <div className="color-options">

                            <button
                                type="button"
                                className={background === "#0c66e4" ? "color-option selected" : "color-option"}
                                style={{ backgroundColor: "#0c66e4" }}
                                onClick={() => setBackground("#0c66e4")}
                                aria-label="Primary blue background"
                            />

                            <button
                                type="button"
                                className={background === "#249ab8" ? "color-option selected" : "color-option"}
                                style={{ backgroundColor: "#249ab8" }}
                                onClick={() => setBackground("#249ab8")}
                                aria-label="Blue background"
                            />

                            <button
                                type="button"
                                className={background === "#3b82f6" ? "color-option selected" : "color-option"}
                                style={{ backgroundColor: "#3b82f6" }}
                                onClick={() => setBackground("#3b82f6")}
                                aria-label="Sky blue background"
                            />

                            <button
                                type="button"
                                className={background === "#5575d9" ? "color-option selected" : "color-option"}
                                style={{ backgroundColor: "#5575d9" }}
                                onClick={() => setBackground("#5575d9")}
                                aria-label="Periwinkle blue background"
                            />

                            <button
                                type="button"
                                className={background === "#174ea6" ? "color-option selected" : "color-option"}
                                style={{ backgroundColor: "#174ea6" }}
                                onClick={() => setBackground("#174ea6")}
                                aria-label="Navy blue background"
                            />

                        </div>

                    </div>

                    <div
                        className="board-preview"
                        style={{ backgroundColor: background }}
                    >
                        <span>Board Preview</span>
                        <strong>{title || "Your Board Title"}</strong>
                    </div>

                    <div className="modal-actions">

                        <button
                            type="button"
                            className="cancel-button"
                            onClick={props.onClose}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="create-button"
                            disabled={isSubmitting || props.isSubmitting}
                        >
                            {isSubmitting ? "Creating..." : "Create Board"}
                        </button>

                    </div>

                </form>

            </div>

        </div>
    );
}

export default CreateBoardModal;
