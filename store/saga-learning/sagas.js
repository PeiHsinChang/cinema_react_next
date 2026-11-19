import { call, put, takeEvery } from "redux-saga/effects";
import { searchRequested, searchSucceeded, searchFailed } from "./search.js";

export async function fetchSearch(query, fetcher = fetch) {
  const params = new URLSearchParams({ name: query });
  const response = await fetcher(`/api/redux-learning/taxa?${params}`);
  const result = await response.json();
  if (!response.ok || result.status === "failed") {
    throw new Error(result.error || "目前無法取得分類資料，請稍後再試。");
  }
  return result;
}

export function* handleSearch(action) {
  try {
    const result = yield call(fetchSearch, action.payload);
    yield put(searchSucceeded(result));
  } catch (error) {
    yield put(searchFailed(error.message));
  }
}

export default function* watchSearch() {
  yield takeEvery(searchRequested.type, handleSearch);
}
