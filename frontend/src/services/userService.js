import axios from "axios";
import API from "./api";

export const getMyProfile = async (token) => {
    const response =await axios.get(`${API}/users/me`,{
        headers:{Authorization:`Bearer ${token}`}});
    return response.data;
}

export const updateMyProfile = async (token, updatedData) => {
    const response =await axios.put(`${API}/users/me`, updatedData,{
        headers:{Authorization:`Bearer ${token}`}});
    return response.data;
}

export const searchUsers = async (token,query) => {
    const response = await axios.get(`${API}/users/search`, { params: { q: query } ,headers:{Authorization:`Bearer ${token}`}});

    return response.data;
}