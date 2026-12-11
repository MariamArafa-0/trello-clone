import apiRequest from "./api.js";

// Get all boards belonging to the logged-in user
export const getBoards = async () => {
    return await apiRequest("/boards", {
        method: "GET"
    });
};

// Create a new board in the database
export const createBoard = async (boardData) => {
    return await apiRequest("/boards", {
        method: "POST",
        body: JSON.stringify(boardData)
    });
};

//edit board
export const updateBoard = async (boardId, updatedData) => {
    return await apiRequest(`/boards/${boardId}`, {
        method: "PUT",
        body: JSON.stringify(updatedData)
    });
};

//delete board
export const deleteBoard = async (boardId) => {
    return await apiRequest(`/boards/${boardId}`, {
        method: "DELETE"
    });
};


// Add a user to a board
export const addBoardMember = async (boardId, memberId) => {
    return await apiRequest(`/boards/${boardId}/members`, {
        method: "POST",
        body: JSON.stringify({ memberId })
    });
};

// Remove a user from a board
export const removeBoardMember = async (boardId, memberId) => {
    return await apiRequest(`/boards/${boardId}/members/${memberId}`, {
        method: "DELETE"
    });
};
// Toggle the star status of a board
export const toggleStarBoard = async (boardId) => {
    return apiRequest(`/boards/${boardId}/star`, {
        method: "PATCH"
    });
};

// Search for boards based on a query

export const searchBoards = async (searchTerm) => {
    const query = encodeURIComponent(searchTerm);

    return apiRequest(`/boards/search?q=${query}`);
};
