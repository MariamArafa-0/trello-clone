import apiRequest from "./api.js";

const path = boardId => `/boards/${boardId}/lists`;

export function getBoardLists(boardId, signal) {
    return apiRequest(path(boardId), { signal });
}

export function addBoardList(boardId, title) {
    return apiRequest(path(boardId), { method: "POST", body: JSON.stringify({ title }) });
}

export function editBoardList(boardId, listId, changes) {
    return apiRequest(`${path(boardId)}/${listId}`, {
        method: "PATCH", body: JSON.stringify(changes)
    });
}

export function moveBoardList(boardId, listId, beforeId) {
    return apiRequest(`${path(boardId)}/${listId}/move`, {
        method: "PATCH", body: JSON.stringify({ beforeId })
    });
}

export function deleteBoardList(boardId, listId) {
    return apiRequest(`${path(boardId)}/${listId}`, { method: "DELETE" });
}
