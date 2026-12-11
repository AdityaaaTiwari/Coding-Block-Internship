import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api, { errorMessage } from "../../../services/api.js";
import { signedIn, logoutUser } from "../auth/authSlice.js";

export const fetchWishlist = createAsyncThunk("wishlist/load", async (userId, { signal, rejectWithValue }) => {
  try {
    return (await api.get("/wishlist", { signal })).data.products;
  } catch (error) {
    return rejectWithValue(errorMessage(error));
  }
});

export const changeWishlist = createAsyncThunk("wishlist/change", async ({ id, remove }, { rejectWithValue }) => {
  try {
    if (remove) {
      await api.delete(`/wishlist/${id}`);
      return null;
    }
    return (await api.put(`/wishlist/${id}`)).data.product;
  } catch (error) {
    return rejectWithValue(errorMessage(error));
  }
});

const initialState = { items: [], requestId: null, mutations: {}, loading: false, error: "" };

const wishlistSlice = createSlice({
  name: "wishlist",
  initialState,
  extraReducers: (builder) => {
    builder.addCase(logoutUser.fulfilled, () => initialState);
    builder.addCase(signedIn, () => initialState);
    builder.addCase(fetchWishlist.pending, (state, action) => {
      state.requestId = action.meta.requestId;
      state.loading = true;
      state.error = "";
    });
    builder.addCase(fetchWishlist.fulfilled, (state, action) => {
      if (state.requestId !== action.meta.requestId) return;
      state.items = action.payload;
      state.loading = false;
    });
    builder.addCase(fetchWishlist.rejected, (state, action) => {
      if (state.requestId !== action.meta.requestId) return;
      state.loading = false;
      if (!action.meta.aborted) state.error = action.payload;
    });
    builder.addCase(changeWishlist.pending, (state, action) => {
      state.mutations[action.meta.arg.id] = action.meta.requestId;
      state.error = "";
    });
    builder.addCase(changeWishlist.fulfilled, (state, action) => {
      const { id } = action.meta.arg;
      if (state.mutations[id] !== action.meta.requestId) return;
      delete state.mutations[id];
      state.items = state.items.filter((item) => item.id !== id);
      if (action.payload) state.items.unshift(action.payload);
    });
    builder.addCase(changeWishlist.rejected, (state, action) => {
      const { id } = action.meta.arg;
      if (state.mutations[id] !== action.meta.requestId) return;
      delete state.mutations[id];
      state.error = action.payload;
    });
  },
});

export default wishlistSlice.reducer;
