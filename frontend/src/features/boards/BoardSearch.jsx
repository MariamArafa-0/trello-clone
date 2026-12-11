
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { searchBoards } from "../../services/boardService.js";
import "./BoardSearch.css";

function BoardSearch() {
    const navigate = useNavigate();

    const [searchTerm, setSearchTerm] = useState("");
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [isOpen, setIsOpen] = useState(false);

    // Automatically search when the user types
    useEffect(() => {
        const trimmedSearchTerm = searchTerm.trim();

        // If the search box is empty, clear the results
        if (!trimmedSearchTerm) {
            setResults([]);
            setLoading(false);
            setError("");
            setIsOpen(false);
            return;
        }

        // Wait 300ms after the user stops typing
        const delaySearch = setTimeout(async () => {
            try {
                setLoading(true);
                setError("");
                setIsOpen(true);

                const data = await searchBoards(trimmedSearchTerm);

                setResults(data.boards || []);
            } catch (err) {
                setError(err.message || "Failed to search boards");
                setResults([]);
            } finally {
                setLoading(false);
            }
        }, 300);

        // Cancel the previous timer if the user types again
        return () => clearTimeout(delaySearch);
    }, [searchTerm]);

    // Navigate to the selected board
    const handleResultClick = (boardId) => {
        navigate(`/board/${boardId}`);

        setSearchTerm("");
        setResults([]);
        setIsOpen(false);
    };

    // Close results when clicking outside the search area
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (!event.target.closest(".board-search")) {
                setIsOpen(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    return (
        <div className="board-search">
            <div className="board-search-form">
                <svg
                    className="board-search-icon"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                >
                    <circle cx="11" cy="11" r="7" />
                    <path d="m20 20-4-4" />
                </svg>

                <input
                    type="text"
                    placeholder="Search boards..."
                    aria-label="Search boards"
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                    onFocus={() => {
                        if (searchTerm.trim()) {
                            setIsOpen(true);
                        }
                    }}
                />
            </div>

            {isOpen && (
                <div className="board-search-results">
                    {loading && (
                        <p className="board-search-message">
                            Searching boards...
                        </p>
                    )}

                    {error && (
                        <p className="board-search-error">{error}</p>
                    )}

                    {!loading && !error && results.length === 0 && (
                        <p className="board-search-message">
                            No boards found.
                        </p>
                    )}

                    {!loading && results.map((board) => (
                        <button
                            type="button"
                            key={board._id}
                            className="board-search-result"
                            onClick={() => handleResultClick(board._id)}
                        >
                            <span className="board-search-result-icon">
                                <span
                                    style={{
                                        backgroundColor:
                                            board.background?.color || "#0c66e4"
                                    }}
                                />
                            </span>

                            <span className="board-search-result-title">
                                {board.title}
                            </span>
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}

export default BoardSearch;
