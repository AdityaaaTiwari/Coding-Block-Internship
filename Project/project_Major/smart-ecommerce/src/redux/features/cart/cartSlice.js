import { createSlice } from "@reduxjs/toolkit";

const storageKey = "bazaar-cart-v1";
function readCart() {
  try {
    const items = JSON.parse(localStorage.getItem(storageKey));
    return Array.isArray(items) ? items.filter((item) =>
      Number.isInteger(item?.id) && item.id > 0 && Number.isInteger(item.quantity)
        && item.quantity > 0 && item.quantity <= 100 && Number.isFinite(Number(item.price)),
    ) : [];
  } catch {
    return [];
  }
}

export function persistCart(items) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(items));
  } catch {
    // The cart remains usable when browser storage is disabled.
  }
}

const cartSlice = createSlice({
  name: "cart",
  initialState: { cartItems: readCart() },
  reducers: {
    addToCart: (state, { payload }) => {
      const item = state.cartItems.find(({ id }) => id === payload.id);
      if (payload.stock < 1) return;
      if (!item && state.cartItems.length < 50) state.cartItems.push({ ...payload, quantity: 1 });
      if (item) Object.assign(item, payload, { quantity: Math.min(item.quantity + 1, payload.stock, 100) });
    },
    increaseQuantity: (state, { payload }) => {
      const item = state.cartItems.find(({ id }) => id === payload);
      if (item && item.quantity < Math.min(100, item.stock)) item.quantity += 1;
    },
    decreaseQuantity: (state, { payload }) => {
      const item = state.cartItems.find(({ id }) => id === payload);
      if (item?.quantity > 1) item.quantity -= 1;
      else state.cartItems = state.cartItems.filter(({ id }) => id !== payload);
    },
    removeFromCart: (state, { payload }) => {
      state.cartItems = state.cartItems.filter(({ id }) => id !== payload);
    },
    removePurchased: (state, { payload }) => {
      for (const item of state.cartItems) {
        const purchased = payload.find(({ product_id }) => product_id === item.id);
        if (purchased) item.quantity -= purchased.quantity;
      }
      state.cartItems = state.cartItems.filter(({ quantity }) => quantity > 0);
    },
  },
});

export const { addToCart, increaseQuantity, decreaseQuantity, removeFromCart, removePurchased } = cartSlice.actions;
export default cartSlice.reducer;
