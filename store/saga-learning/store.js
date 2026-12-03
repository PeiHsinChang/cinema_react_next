import { configureStore } from "@reduxjs/toolkit";
import createSagaMiddleware from "redux-saga";
import counter from "../redux-learning/counter.js";
import data, { hydrateSearch } from "./search.js";
import watchSearch from "./sagas.js";

export function makeSagaStore(preloadedState) {
  const sagaMiddleware = createSagaMiddleware();
  const store = configureStore({
    reducer: { counter, data },
    preloadedState,
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(sagaMiddleware),
  });
  let task;
  function start() {
    if (typeof window === "undefined") return;
    if (!task?.isRunning()) task = sagaMiddleware.run(watchSearch);
  }
  function stop() {
    if (task) task.cancel();
    task = undefined;
    if (["waiting", "loading"].includes(store.getState().data.status)) {
      store.dispatch(hydrateSearch({ items: [], total: 0, query: "", status: "idle", error: null }));
    }
  }
  return {
    store,
    start,
    stop,
    applyServerData(data) {
      stop();
      store.dispatch(hydrateSearch(data));
      start();
    },
  };
}
