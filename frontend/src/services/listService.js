import apiRequest from "./api.js";

const path = boardId => `/boards/${boardId}/lists`;

export function getBoardLists(boardId, signal) {
    return apiRequest(path(boardId), { signal });
}

export function addBoardList(boardId, changes) {
    // Keep older callers that only send a title compatible.
    const body = typeof changes === "string" ? { title: changes } : changes;
    return apiRequest(path(boardId), { method: "POST", body: JSON.stringify(body) });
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

export function getArchivedLists(boardId, signal) {
    return apiRequest(boardId ? `${path(boardId)}/archived` : "/boards/archived/lists", { signal });
}
export function archiveBoardList(boardId, listId) {
    return apiRequest(`${path(boardId)}/${listId}/archive`, { method: "PATCH" });
}
export function restoreBoardList(boardId, listId) {
    return apiRequest(`${path(boardId)}/${listId}/restore`, { method: "PATCH" });
}
