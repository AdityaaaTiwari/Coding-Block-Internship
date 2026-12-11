import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "/api",
  withCredentials: true,
  timeout: 15_000,
});

export function errorMessage(error) {
  return error.response?.data?.message || error.message || "Unable to complete the request";
}

export default api;
