import axios from "axios";
import API from "./api";

export const registerUser = async (userData) => {
    
        const response= await axios.post(`${API}/auth/register`,userData);
        return response.data;
   
}

export const LoginUser = async (credentials) => {
    const response= await axios.post(`${API}/auth/login`,credentials);
    return response.data;
}