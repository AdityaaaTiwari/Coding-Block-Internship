import api from "./api.js";

export const getProducts = async (params, signal) => (await api.get("/products", { params, signal })).data;
export const getProduct = async (id, signal) => (await api.get(`/products/${id}`, { signal })).data.product;
export const getCategories = async (signal) => (await api.get("/categories", { signal })).data.categories;
export const getManagedProducts = async (signal) => (await api.get("/products/manage", { signal })).data.products;
export const createProduct = async (data) => api.post("/products", data);
export const updateProduct = async (id, data) => api.put(`/products/${id}`, data);
export const deleteProduct = async (id) => api.delete(`/products/${id}`);
