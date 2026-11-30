
import { useState } from "react";
import "./CreateBoardModal.css";

function CreateBoardModal(props) {

    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [background, setBackground] = useState("#7665d9");

    const handleSubmit = (event) => {

        event.preventDefault();

        const newBoard = {
            title: title,
            description: description,
            background: background
        };

        props.onCreate(newBoard);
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
                                className={background === "#7665d9" ? "color-option selected" : "color-option"}
                                style={{ backgroundColor: "#7665d9" }}
                                onClick={() => setBackground("#7665d9")}
                                aria-label="Purple background"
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
                                className={background === "#199b7d" ? "color-option selected" : "color-option"}
                                style={{ backgroundColor: "#199b7d" }}
                                onClick={() => setBackground("#199b7d")}
                                aria-label="Green background"
                            />

                            <button
                                type="button"
                                className={background === "#e56b91" ? "color-option selected" : "color-option"}
                                style={{ backgroundColor: "#e56b91" }}
                                onClick={() => setBackground("#e56b91")}
                                aria-label="Pink background"
                            />

                            <button
                                type="button"
                                className={background === "#e9a23b" ? "color-option selected" : "color-option"}
                                style={{ backgroundColor: "#e9a23b" }}
                                onClick={() => setBackground("#e9a23b")}
                                aria-label="Orange background"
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
                        >
                            Create Board
                        </button>

                    </div>

                </form>

            </div>

        </div>
    );
}

export default CreateBoardModal;
