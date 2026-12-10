import axios from "axios";
import { API_BASE_URL } from "./api.js";

export const getMyProfile = async (token) => {
    const response = await axios.get(`${API_BASE_URL}/users/me`, {
        headers: { Authorization: `Bearer ${token}` }
    });
    return response.data;
};

export const updateMyProfile = async (token, updatedData) => {
    const response = await axios.put(`${API_BASE_URL}/users/me`, updatedData, {
        headers: { Authorization: `Bearer ${token}` }
    });
    return response.data;
};

export const searchUsers = async (token, query) => {
    const response = await axios.get(`${API_BASE_URL}/users/search`, {
        params: { q: query },
        headers: { Authorization: `Bearer ${token}` }
    });
    return response.data;
};
