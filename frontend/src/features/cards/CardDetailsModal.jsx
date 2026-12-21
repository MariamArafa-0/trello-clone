import { useEffect, useRef, useState } from "react";
import { getCardDetails } from "../../services/cardService.js";
import { useAuth } from "../../context/AuthContext.jsx";
import useBoardSocket from "../../realtime/useBoardSocket.js";
import { RESYNC_EVENT } from "../../realtime/socket.js";
import CardMembers from "./CardMembers.jsx";
import CardLabels from "./CardLabels.jsx";
import CardDueDate from "./CardDueDate.jsx";
import CardChecklists from "./CardChecklists.jsx";
import CardComments from "./CardComments.jsx";
import "./CardDetailsModal.css";

/**
 * Card details modal (Member 5).
 *
 * Props:
 *  - renderHeader  optional (card, updateCard) => node, replaces the plain heading (Member 4 adds
 *                  title and description editing, move, cover, copy, archive and delete here)
 *  - cardId        id of the card to show
 *  - boardId       id of the card's board
 *  - boardMembers  board.members (populated users) used by the assign picker
 *  - onClose(card) called when the modal closes, with the latest card data
 *                  so the board can refresh the small card
 */
function CardDetailsModal({ cardId, boardId, boardMembers = [], onClose, renderHeader }) {
    const { user } = useAuth();
    const currentUserId = user?.id || user?._id;

    const [card, setCard] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const cardRef = useRef(null);
    useEffect(() => {
        cardRef.current = card;
    }, [card]);

    useEffect(() => {
        let ignore = false;

        const load = async () => {
            try {
                setLoading(true);
                setError("");
                const data = await getCardDetails(cardId);
                if (!ignore) setCard(data.card);
            } catch (err) {
                if (!ignore) setError(err.message);
            } finally {
                if (!ignore) setLoading(false);
            }
        };

        load();
        return () => {
            ignore = true;
        };
    }, [cardId]);

    // Real-time: other members change this card, its comments, or the board's labels
    const [commentsVersion, setCommentsVersion] = useState(0);
    const [labelsVersion, setLabelsVersion] = useState(0);
    const reloadTimer = useRef(null);

    useEffect(() => () => clearTimeout(reloadTimer.current), []);

    // Reloads the card without a spinner. Several events in a row cause one reload.
    const scheduleCardReload = () => {
        clearTimeout(reloadTimer.current);
        reloadTimer.current = setTimeout(async () => {
            try {
                const data = await getCardDetails(cardId);
                setCard(data.card);
            } catch {
                // the next event, or reopening the card, tries again
            }
        }, 200);
    };

    useBoardSocket(boardId, (event, payload) => {
        // The connection dropped and came back: reload everything this modal shows.
        if (event === RESYNC_EVENT) {
            setCommentsVersion((value) => value + 1);
            setLabelsVersion((value) => value + 1);
            scheduleCardReload();
            return;
        }

        const target = payload.cardId ?? payload.card?._id;

        if (event === "card:deleted" && target === cardId) {
            onClose?.(null);
            return;
        }
        if (event.startsWith("label:")) {
            setLabelsVersion((value) => value + 1);
            scheduleCardReload();
            return;
        }
        if (target !== cardId) return; // an event about another card

        if (event.startsWith("comment:")) {
            setCommentsVersion((value) => value + 1);
            return;
        }
        scheduleCardReload();
    });

    const close = () => onClose?.(cardRef.current);

    useEffect(() => {
        const handleKeyDown = (event) => {
            if (event.key === "Escape") onClose?.(cardRef.current);
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [onClose]);

    // Children call this with a patch object, or a function (card) => patch
    const updateCard = (patch) =>
        setCard((prev) => ({ ...prev, ...(typeof patch === "function" ? patch(prev) : patch) }));

    return (
        <div
            className="cd-overlay"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) close();
            }}
        >
            <div className="cd-modal" role="dialog" aria-modal="true" aria-label="Card details">
                <button type="button" className="cd-close" onClick={close} aria-label="Close card">
                    ✕
                </button>

                {loading && <p className="cd-muted">Loading card...</p>}
                {error && <p className="cd-error" role="alert">{error}</p>}

                {card && (
                    <>
                        {renderHeader ? renderHeader(card, updateCard) : (
                            <header className="cd-header">
                                <h2>{card.title}</h2>
                                {card.description && <p className="cd-description">{card.description}</p>}
                            </header>
                        )}

                        <CardMembers
                            cardId={card._id}
                            assignees={card.assignees || []}
                            boardMembers={boardMembers}
                            onChange={(assignees) => updateCard({ assignees })}
                        />

                        <CardLabels
                            cardId={card._id}
                            boardId={boardId}
                            labels={card.labels || []}
                            refreshKey={labelsVersion}
                            onChange={(labels) => updateCard({ labels })}
                        />

                        <CardDueDate
                            cardId={card._id}
                            dueDate={card.dueDate}
                            isComplete={card.isComplete}
                            onChange={(patch) => updateCard(patch)}
                        />

                        <CardChecklists
                            cardId={card._id}
                            checklists={card.checklists || []}
                            onChange={(change) =>
                                updateCard((prev) => ({ checklists: change(prev.checklists || []) }))
                            }
                        />

                        <CardComments cardId={card._id} currentUserId={currentUserId} reloadKey={commentsVersion} />
                    </>
                )}
            </div>
        </div>
    );
}

export default CardDetailsModal;
