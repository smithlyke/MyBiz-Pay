import axios from "axios";

// pre-confiquired bridge to our backend server
const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
    // Critical: this tells  the browser to send and receive our HTTP-only login cookie
    withCredentials: true
});
export default api;