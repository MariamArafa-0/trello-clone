import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { searchCards } from "./cardsService.js";
import Icon from "./icons.jsx";
import { EMPTY_FILTER } from "./cardUtils.js";

// Search and filter bar. Typing filters this board and also looks in your other boards.
export default function CardToolbar({ boardId, filter, setFilter, labels, members }) {
    const [elsewhere, setElsewhere] = useState([]);
    const search = useRef(null);
    const navigate = useNavigate();

    // Wait 300 ms after the last key press before asking the server ("debounce").
    useEffect(() => {
        const text = filter.text.trim();
        if (text.length < 2) return;

        let outdated = false;
        const timer = setTimeout(async () => {
            try {
                const { cards } = await searchCards(text);
                if (!outdated) setElsewhere(cards.filter((card) => card.board && card.board._id !== boardId));
            } catch {
                if (!outdated) setElsewhere([]);
            }
        }, 300);
        return () => { outdated = true; clearTimeout(timer); };
    }, [filter.text, boardId]);

    // Press "/" anywhere on the board to jump to the search box.
    useEffect(() => {
        const onKey = (event) => {
            if (event.key !== "/" || event.target.closest("input, textarea, select, dialog")) return;
            event.preventDefault();
            search.current.focus();
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, []);

    const set = (key) => (event) => setFilter({ ...filter, [key]: event.target.value });
    const isFiltering = Object.values(filter).some(Boolean);

    return (
        <div className="tc-toolbar tc-scope">
            <div className="tc-search">
                <Icon name="search" />
                <input ref={search} value={filter.text} onChange={set("text")}
                    placeholder="Search cards ( / )" aria-label="Search cards" />
                {filter.text.trim().length >= 2 && elsewhere.length > 0 && (
                    <div className="tc-results">
                        <p>In your other boards</p>
                        {elsewhere.map((card) => (
                            <button key={card._id} type="button" onClick={() => {
                                setFilter(EMPTY_FILTER);
                                navigate(`/board/${card.board._id}?card=${card._id}`);
                            }}>
                                <strong>{card.title}</strong>
                                <span>{card.board.title}{card.list && ` · ${card.list.title}`}</span>
                            </button>
                        ))}
                    </div>
                )}
            </div>

            <select value={filter.label} onChange={set("label")} aria-label="Filter by label">
                <option value="">All labels</option>
                {labels.map((label) => <option key={label._id} value={label._id}>{label.name || label.color}</option>)}
            </select>
            <select value={filter.member} onChange={set("member")} aria-label="Filter by member">
                <option value="">All members</option>
                {members.map((user) => <option key={user._id} value={user._id}>{user.fullName}</option>)}
            </select>
            <select value={filter.due} onChange={set("due")} aria-label="Filter by due date">
                <option value="">Any due date</option>
                <option value="overdue">Overdue</option>
                <option value="soon">Due in 24 hours</option>
                <option value="later">Due later</option>
                <option value="complete">Complete</option>
            </select>

            {isFiltering && (
                <button type="button" className="tc-glass" onClick={() => setFilter(EMPTY_FILTER)}>Clear</button>
            )}
        </div>
    );
}
