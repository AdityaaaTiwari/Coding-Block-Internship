import api from "./api.js";

export const login = async (data) => (await api.post("/auth/login", data)).data.user;
export const register = async (data) => (await api.post("/auth/register", data)).data.user;
export const profile = async (signal) => (await api.get("/auth/session", { signal })).data.user;
export const saveProfile = async (data) => (await api.patch("/auth/me", data)).data.user;
export const logout = async () => api.post("/auth/logout");
