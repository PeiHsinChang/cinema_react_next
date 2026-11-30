import { createSlice } from "@reduxjs/toolkit";

const searchSlice = createSlice({
  name: "sagaSearch",
  initialState: { items: [], total: 0, query: "", status: "idle", error: null },
  reducers: {
    searchRequested(state, action) {
      return { items: [], total: 0, query: action.payload, status: "waiting", error: null };
    },
    searchStarted(state) { state.status = "loading"; },
    searchPaused() {
      return { items: [], total: 0, query: "", status: "idle", error: null };
    },
    searchSucceeded(state, action) { return action.payload; },
    searchFailed(state, action) {
      state.status = "failed";
      state.error = action.payload;
    },
    searchCleared() {
      return { items: [], total: 0, query: "", status: "idle", error: null };
    },
    hydrateSearch(state, action) { return action.payload; },
  },
});

export const { searchRequested, searchStarted, searchPaused, searchSucceeded, searchFailed, searchCleared, hydrateSearch } = searchSlice.actions;
export default searchSlice.reducer;
