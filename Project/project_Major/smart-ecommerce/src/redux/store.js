import { configureStore } from "@reduxjs/toolkit";
import cart, { persistCart } from "./features/cart/cartSlice";
import wishlist from "./features/whislist/whislistSlice";
import auth from "./features/auth/authSlice";

export const store = configureStore({ reducer: { cart, wishlist, auth } });
let saved = store.getState().cart.cartItems;
store.subscribe(() => {
  const items = store.getState().cart.cartItems;
  if (items === saved) return;
  saved = items;
  persistCart(items);
});
