import { call, put, takeLatest, cancelled, delay } from "redux-saga/effects";
import { searchRequested, searchStarted, searchPaused, searchSucceeded, searchFailed, searchCleared } from "./search.js";

export async function fetchSearch(query, signal, fetcher = fetch) {
  const params = new URLSearchParams({ name: query });
  const response = await fetcher(`/api/redux-learning/taxa?${params}`, { signal });
  const result = await response.json();
  if (!response.ok || result.status === "failed") {
    throw new Error(result.error || "目前無法取得分類資料，請稍後再試。");
  }
  return result;
}

export function* handleSearch(action) {
  if (action.type !== searchRequested.type) return;
  const controller = new AbortController();
  try {
    yield delay(500);
    yield put(searchStarted());
    const result = yield call(fetchSearch, action.payload, controller.signal);
    yield put(searchSucceeded(result));
  } catch (error) {
    yield put(searchFailed(error.message));
  } finally {
    if (yield cancelled()) controller.abort();
  }
}

export default function* watchSearch() {
  yield takeLatest([searchRequested.type, searchCleared.type, searchPaused.type], handleSearch);
}
