import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { logout, profile, saveProfile } from "../../../services/authService.js";
import { errorMessage } from "../../../services/api.js";

function authAction(name, service) {
  return createAsyncThunk(`auth/${name}`, async (input, { rejectWithValue, signal }) => {
    try {
      return await service(input, signal);
    } catch (error) {
      return rejectWithValue(errorMessage(error));
    }
  });
}

export const restoreSession = authAction("restore", (_input, signal) => profile(signal));
export const updateProfile = authAction("updateProfile", saveProfile);
export const logoutUser = authAction("logout", async () => {
  try {
    await logout();
  } catch (error) {
    if (error.response?.status !== 401) throw error;
  }
});

const authSlice = createSlice({
  name: "auth",
  initialState: { user: null, ready: false },
  reducers: {
    signedIn: (_state, { payload }) => ({ user: payload, ready: true }),
  },
  extraReducers: (builder) => {
    builder.addCase(restoreSession.rejected, (state, action) => {
      if (!action.meta.aborted) state.ready = true;
    });
    builder.addCase(restoreSession.fulfilled, (state, { payload }) => {
      if (!state.ready) {
        state.ready = true;
        state.user = payload;
      }
    });
    builder.addCase(updateProfile.fulfilled, (state, { payload }) => {
      if (state.user?.id === payload.id) state.user = payload;
    });
    builder.addCase(logoutUser.fulfilled, (state) => { state.user = null; });
  },
});

export const { signedIn } = authSlice.actions;
export default authSlice.reducer;
