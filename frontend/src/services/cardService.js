import apiRequest from "./api.js";

const send = (method, body) => ({ method, body: JSON.stringify(body) });

// ----- Card details -----
export const getCardDetails = (cardId) => apiRequest(`/cards/${cardId}/details`);

// body: { add: [userId] } or { remove: [userId] }
export const updateCardMembers = (cardId, body) =>
    apiRequest(`/cards/${cardId}/members`, send("PATCH", body));

// body: { add: [labelId] } or { remove: [labelId] }
export const updateCardLabels = (cardId, body) =>
    apiRequest(`/cards/${cardId}/labels`, send("PATCH", body));

// body: { dueDate?: ISO string | null, isComplete?: boolean }
export const updateCardDates = (cardId, body) =>
    apiRequest(`/cards/${cardId}/due-date`, send("PATCH", body));

// ----- Comments -----
export const getComments = (cardId) => apiRequest(`/cards/${cardId}/comments`);

export const addComment = (cardId, text) =>
    apiRequest(`/cards/${cardId}/comments`, send("POST", { text }));

export const updateComment = (commentId, text) =>
    apiRequest(`/comments/${commentId}`, send("PUT", { text }));

export const deleteComment = (commentId) =>
    apiRequest(`/comments/${commentId}`, { method: "DELETE" });

// ----- Board labels -----
export const getBoardLabels = (boardId) => apiRequest(`/boards/${boardId}/labels`);

export const createLabel = (boardId, body) =>
    apiRequest(`/boards/${boardId}/labels`, send("POST", body));

export const deleteLabel = (labelId) =>
    apiRequest(`/labels/${labelId}`, { method: "DELETE" });

// ----- Checklists -----
export const createChecklist = (cardId, title) =>
    apiRequest(`/cards/${cardId}/checklists`, send("POST", { title }));

export const updateChecklist = (checklistId, body) =>
    apiRequest(`/checklists/${checklistId}`, send("PUT", body));

export const deleteChecklist = (checklistId) =>
    apiRequest(`/checklists/${checklistId}`, { method: "DELETE" });

export const addChecklistItem = (checklistId, text) =>
    apiRequest(`/checklists/${checklistId}/items`, send("POST", { text }));

// body: { text?, isChecked? }
export const updateChecklistItem = (itemId, body) =>
    apiRequest(`/checklist-items/${itemId}`, send("PATCH", body));

export const deleteChecklistItem = (itemId) =>
    apiRequest(`/checklist-items/${itemId}`, { method: "DELETE" });

// ----- AI -----
export const summarizeCard = (cardId) =>
    apiRequest(`/cards/${cardId}/summarize`, { method: "POST" });
