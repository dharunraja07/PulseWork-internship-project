import { io } from "socket.io-client";

export const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD
    ? "https://pulsework-ai-se4p.onrender.com"
    : "http://localhost:3000");

export const socket = io(API_BASE_URL, {
  autoConnect: false,
  auth: (callback) => {
    callback({ token: localStorage.getItem("Token") });
  },
});
