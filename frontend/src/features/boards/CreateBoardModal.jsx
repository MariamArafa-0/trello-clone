
import { useState } from "react";
import "./CreateBoardModal.css";

const BACKGROUND_COLORS = [
    "#dc2626", "#ea580c", "#ca8a04", "#65a30d",
    "#16a34a", "#0d9488", "#0891b2", "#0c66e4",
    "#4f46e5", "#7e22ce", "#c026d3", "#db2777"
];

function getPreviewTextColor(hexColor) {
    const channels = [0, 2, 4].map((index) =>
        parseInt(hexColor.slice(index + 1, index + 3), 16) / 255
    );
    const luminance = channels
        .map((channel) =>
            channel <= 0.04045
                ? channel / 12.92
                : ((channel + 0.055) / 1.055) ** 2.4
        )
        .reduce((total, channel, index) =>
            total + channel * [0.2126, 0.7152, 0.0722][index], 0
        );

    return luminance > 0.179 ? "#172b4d" : "#ffffff";
}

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
                            {BACKGROUND_COLORS.map((color) => (
                                <button
                                    key={color}
                                    type="button"
                                    className={background === color ? "color-option selected" : "color-option"}
                                    style={{ backgroundColor: color }}
                                    onClick={() => setBackground(color)}
                                    aria-label={`Set board background to ${color}`}
                                    title={color}
                                />
                            ))}
                        </div>

                        <div className="custom-color-control">
                            <label htmlFor="create-board-custom-color">Choose any color</label>
                            <input
                                id="create-board-custom-color"
                                type="color"
                                value={background}
                                onChange={(event) => setBackground(event.target.value)}
                                aria-label="Choose any background color"
                            />
                        </div>

                    </div>

                    <div
                        className="board-preview"
                        style={{
                            backgroundColor: background,
                            color: getPreviewTextColor(background)
                        }}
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
