
import axios from "axios";
import { socket } from "./socket";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
const api = axios.create({
  baseURL: API_BASE_URL,
});

export { socket };

// Attach the logged-in user's token to every API request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("Token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export default api;
