import api from "./api.js";

export const getOrders = async (params, signal) => (await api.get("/orders", { params, signal })).data;
export const getOrder = async (id, signal) => (await api.get(`/orders/${id}`, { signal })).data.order;
export const quoteOrder = async (items, signal) => (await api.post("/orders/quote", { items }, { signal })).data;
export const createOrder = async (data, key) =>
  (await api.post("/orders", data, { headers: { "Idempotency-Key": key } })).data.order;
export const updateOrderItem = async (orderId, itemId, status) =>
  (await api.patch(`/orders/${orderId}/items/${itemId}`, { status })).data.item;
