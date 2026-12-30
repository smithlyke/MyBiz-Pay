import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  withCredentials: true,
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Optional: trigger logout cleanup or redirect if not already on login/register
      console.warn("Session expired or unauthorized");
    }
    return Promise.reject(error);
  }
);

export default api;
