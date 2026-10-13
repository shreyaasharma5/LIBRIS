import axios from "axios";

// Keep this in sync with Backend/.env (PORT=5001).
// Vite reads VITE_* variables at startup, so restart the frontend after changing .env.
const configuredBaseURL = import.meta.env.VITE_API_URL?.trim();
const baseURL = (configuredBaseURL || "http://localhost:5001").replace(/\/+$/, "");

const api = axios.create({
  baseURL,
  timeout: 15000,
  headers: {
    Accept: "application/json",
  },
});

export default api;
