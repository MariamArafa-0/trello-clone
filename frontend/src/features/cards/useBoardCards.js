// All cards of one board, plus the actions that change them.
// Lists are loaded by Member 3's BoardLists; "refreshKey" changes whenever they reload.
import { useCallback, useEffect, useRef, useState } from "react";
import * as api from "./cardsService.js";
import { placeCard } from "./cardUtils.js";

export default function useBoardCards(boardId, refreshKey = 0) {
    const [cards, setCards] = useState([]);
    const [loaded, setLoaded] = useState(false);
    const [error, setError] = useState("");
    // Moves are sent one after another, so the server gets them in the order you made them.
    const moveQueue = useRef(Promise.resolve());

    const reload = useCallback(
        () => api.getBoardCards(boardId).then((data) => setCards(data.cards)),
        [boardId]
    );

    useEffect(() => {
        let outdated = false;
        api.getBoardCards(boardId)
            .then((data) => { if (outdated) return; setCards(data.cards); setLoaded(true); })
            .catch((err) => { if (!outdated) setError(err.message); });
        return () => { outdated = true; };
    }, [boardId, refreshKey]);

    // Runs a request. On failure shows the message and reloads the true state.
    const run = useCallback(async (request) => {
        try {
            setError("");
            return await request();
        } catch (err) {
            setError(err.message);
            await reload().catch(() => {});
            return null;
        }
    }, [reload]);

    const replace = (card) =>
        setCards((current) => current.map((item) => (item._id === card._id ? card : item)));
    const remove = (cardId) =>
        setCards((current) => current.filter((item) => item._id !== cardId));

    const addCard = (listId, title) => run(async () => {
        const { card } = await api.createCard(listId, title);
        setCards((current) => [...current, card]);
        return card;
    });

    const editCard = (cardId, changes) => {
        // Show simple changes immediately, then confirm with the server.
        const { coverColor, ...fields } = changes;
        setCards((current) => current.map((item) => {
            if (item._id !== cardId) return item;
            const cover = coverColor === undefined ? item.cover : { ...item.cover, color: coverColor };
            return { ...item, ...fields, cover };
        }));
        return run(async () => replace((await api.updateCard(cardId, changes)).card));
    };

    // Optimistic update: the card moves on screen first, then we save it.
    const moveCard = (cardId, listId, beforeId) => {
        const result = placeCard(cards, cardId, listId, beforeId);
        setCards(result.cards);
        moveQueue.current = moveQueue.current.then(() =>
            run(() => api.moveCard(cardId, listId, result.index))
        );
    };

    const archiveCard = (cardId) => {
        remove(cardId);
        return run(() => api.archiveCard(cardId, true));
    };

    const copyCard = (cardId) => run(async () => {
        const { card } = await api.copyCard(cardId);
        setCards((current) => [...current, card]);
        return card;
    });

    const deleteCard = (cardId) => run(async () => {
        await api.deleteCard(cardId);
        remove(cardId);
        return true;
    });

    return { cards, loaded, error, setError, reload, addCard, editCard, moveCard, archiveCard, copyCard, deleteCard };
}
