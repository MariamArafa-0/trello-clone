import apiRequest from "./api.js";

export function getBoardLists(boardId) {
    return apiRequest(`/boards/${boardId}/lists`);
}

export function addBoardList(boardId, title) {
    return apiRequest(`/boards/${boardId}/lists`, {
        method: "POST",
        body: JSON.stringify({ title })
    });
}