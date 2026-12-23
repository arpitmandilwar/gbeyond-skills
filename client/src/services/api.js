import axios from "axios";

// The backend address lives only here, read from VITE_API_URL when the app is built.
//   Development, variable not set -> http://localhost:5000
//   Production, variable not set  -> the same address as the website (the host forwards /api to the backend)
//   Variable set                  -> that address (no trailing slash)
const configured = import.meta.env.VITE_API_URL;
const fallback = import.meta.env.DEV ? "http://localhost:5000" : "";
const API_URL = String(configured ?? fallback).trim().replace(/\/+$/, "");

const api = axios.create({
  baseURL: `${API_URL}/api`,
  timeout: 15000,
  withCredentials: true, // sends the login cookie
  headers: { "Content-Type": "application/json" },
});

export default api;