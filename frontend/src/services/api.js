// Shared API configuration
export const API_BASE_URL = "http://localhost:5000/api";

// Shared fetch function for Board API requests
const apiRequest = async (endpoint, options = {}) => {
    const token = localStorage.getItem("token");

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(token && { Authorization: `Bearer ${token}` }),
            ...options.headers
        }
    });

    const text = await response.text();
    let data = {};

    if (text) {
        try {
            data = JSON.parse(text);
        } catch {
            data = {};
        }
    }

    if (!response.ok) {
        throw new Error(data.message || data.mesage || "Something went wrong");
    }

    return data;
};

export default apiRequest;
