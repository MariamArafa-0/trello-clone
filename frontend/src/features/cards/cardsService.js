// Every card request goes through the team's shared apiRequest (adds the token).
import apiRequest from "../../services/api.js";

const send = (url, method, body) =>
    apiRequest(url, { method, ...(body && { body: JSON.stringify(body) }) });

export const getBoardCards = (boardId, archived = false) =>
    apiRequest(`/boards/${boardId}/cards?archived=${archived}`);
export const searchCards = (text) => apiRequest(`/cards/search?q=${encodeURIComponent(text)}`);

export const createCard = (listId, title) => send(`/lists/${listId}/cards`, "POST", { title });
export const updateCard = (cardId, changes) => send(`/cards/${cardId}`, "PUT", changes);
export const moveCard = (cardId, listId, index) =>
    send(`/cards/${cardId}/move`, "PATCH", { listId, index });
export const archiveCard = (cardId, isArchived) =>
    send(`/cards/${cardId}/archive`, "PATCH", { isArchived });
export const copyCard = (cardId) => send(`/cards/${cardId}/copy`, "POST");
export const deleteCard = (cardId) => send(`/cards/${cardId}`, "DELETE");

// "Archived items" dialog of Member 3 asks for { load(boardId, signal), restore(item) }.
export const cardArchiveAdapter = {
    load: async (boardId, signal) => {
        const query = boardId ? `?boardId=${boardId}` : "";
        const { cards } = await apiRequest(`/cards/archived${query}`, { signal });
        return cards.map((card) => ({
            ...card,
            boardTitle: `${card.boardTitle} · ${card.listTitle ?? "deleted list"}${card.listArchived ? " (archived list)" : ""}`
        }));
    },
    restore: (item) => archiveCard(item._id, false)
};
