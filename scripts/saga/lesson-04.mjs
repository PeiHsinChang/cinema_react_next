import assert from "node:assert/strict";
import { makeSagaStore } from "../../store/saga-learning/store.js";
import { searchRequested } from "../../store/saga-learning/search.js";
import { increment } from "../../store/redux-learning/counter.js";

const originalFetch = globalThis.fetch;
const runtime = makeSagaStore();
const other = makeSagaStore();
let calls = 0;
let release;
function waitFor(store, status) {
  return new Promise((resolve, reject) => {
    const unsubscribe = store.subscribe(() => {
      if (store.getState().data.status === status) {
        clearTimeout(timer);
        unsubscribe();
        resolve();
      }
    });
    const timer = setTimeout(() => { unsubscribe(); reject(new Error("逾時")); }, 1000);
  });
}
try {
  globalThis.fetch = async (url) => {
    calls++;
    const query = new URL(url, "http://localhost").searchParams.get("name");
    if (query === "等待") await new Promise((resolve) => { release = resolve; });
    const failed = query === "失敗";
    return { ok: !failed, json: async () => ({
      items: query === "空結果" ? [] : [{ taxonUUID: "test", vernacularName: query }],
      total: query === "空結果" ? 0 : 1, query,
      status: failed ? "failed" : "succeeded", error: failed ? "測試錯誤" : null,
    }) };
  };
  runtime.start();
  runtime.store.dispatch(searchRequested("SSR 不監聽"));
  assert.equal(calls, 0);
  globalThis.window = {};
  runtime.start();
  runtime.start();
  assert.equal(calls, 0);
  runtime.store.dispatch(increment());
  for (const query of ["龍蜥 & test", "空結果", "失敗", "重試"]) {
    const completed = waitFor(runtime.store, query === "失敗" ? "failed" : "succeeded");
    runtime.store.dispatch(searchRequested(query));
    assert.equal(runtime.store.getState().data.status, "loading");
    await completed;
    const data = runtime.store.getState().data;
    assert.equal(data.query, query);
    if (query === "空結果") assert.deepEqual(data.items, []);
    if (query === "失敗") assert.equal(data.error, "測試錯誤");
  }
  assert.equal(calls, 4);
  assert.equal(runtime.store.getState().counter.value, 1);
  assert.equal(other.store.getState().data.status, "idle");
  runtime.store.dispatch(searchRequested("等待"));
  runtime.stop();
  const stopped = runtime.store.getState();
  release();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(runtime.store.getState(), stopped);
  runtime.start();
  const completed = waitFor(runtime.store, "succeeded");
  runtime.store.dispatch(searchRequested("重啟"));
  await completed;
  assert.equal(calls, 6);
  console.log("驗證通過：成功、空結果、失敗、重試、編碼、隔離、SSR 不啟動、停止與重啟。");
} finally {
  runtime.stop();
  other.stop();
  globalThis.fetch = originalFetch;
  delete globalThis.window;
}
