import assert from "node:assert/strict";
import { makeSagaStore } from "../../store/saga-learning/store.js";
import { searchRequested, searchCleared } from "../../store/saga-learning/search.js";
import { increment } from "../../store/redux-learning/counter.js";

const originalFetch = globalThis.fetch;
const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
const runtime = makeSagaStore();
const requests = [];
const states = [];
const unsubscribe = runtime.store.subscribe(() => states.push(runtime.store.getState().data));
const flush = () => new Promise((resolve) => setImmediate(resolve));

function result(query) {
  return { items: [{ taxonUUID: query, vernacularName: query }], total: 1,
    query, status: "succeeded", error: null };
}

try {
  globalThis.window = {};
  globalThis.fetch = (url, { signal }) => new Promise((resolve, reject) => {
    const query = new URL(url, "http://localhost").searchParams.get("name");
    const request = {
      query, signal, aborted: false,
      succeed() { resolve({ ok: true, json: async () => result(query) }); },
      fail() { reject(new Error("測試網路錯誤")); },
    };
    signal.addEventListener("abort", () => {
      request.aborted = true;
      if (query !== "慢 A") reject(new DOMException("Aborted", "AbortError"));
    }, { once: true });
    requests.push(request);
  });
  runtime.start();
  runtime.store.dispatch(increment());

  runtime.store.dispatch(searchRequested("慢 A"));
  const a = requests.at(-1);
  runtime.store.dispatch(searchRequested("快 B"));
  const b = requests.at(-1);
  assert.equal(a.aborted, true);
  assert.equal(b.signal.aborted, false);
  assert.equal(runtime.store.getState().data.status, "loading");
  b.succeed();
  await flush();
  assert.deepEqual(runtime.store.getState().data, result("快 B"));
  a.succeed();
  await flush();
  assert.deepEqual(runtime.store.getState().data, result("快 B"));
  console.log("1. 慢 A → 快 B → A 晚回來，最後仍保留 B；A 的 signal 已中止。");

  runtime.store.dispatch(searchRequested("可中止 A"));
  const abortable = requests.at(-1);
  runtime.store.dispatch(searchRequested("下一筆"));
  assert.equal(abortable.aborted, true);
  requests.at(-1).succeed();
  await flush();
  assert.equal(runtime.store.getState().data.query, "下一筆");
  assert.equal(states.some((state) => state.status === "failed"), false);
  console.log("2. fetch 因取消而拒絕 Promise，不會顯示查詢失敗。");

  runtime.store.dispatch(searchRequested("清空前"));
  const clearing = requests.at(-1);
  const count = requests.length;
  runtime.store.dispatch(searchCleared());
  await flush();
  assert.equal(clearing.aborted, true);
  assert.equal(requests.length, count);
  assert.deepEqual(runtime.store.getState().data, {
    items: [], total: 0, query: "", status: "idle", error: null,
  });
  console.log("3. 清空會取消工作、清除結果，沒有新增請求。");

  runtime.store.dispatch(searchRequested("離頁前"));
  const leaving = requests.at(-1);
  runtime.stop();
  await flush();
  assert.equal(leaving.aborted, true);
  assert.equal(runtime.store.getState().data.status, "idle");
  assert.equal(states.some((state) => state.status === "failed"), false);

  runtime.start();
  runtime.start();
  runtime.store.dispatch(searchRequested("真實失敗"));
  requests.at(-1).fail();
  await flush();
  assert.equal(runtime.store.getState().data.status, "failed");
  assert.equal(runtime.store.getState().data.error, "測試網路錯誤");
  runtime.store.dispatch(searchRequested("重試"));
  requests.at(-1).succeed();
  await flush();
  assert.deepEqual(runtime.store.getState().data, result("重試"));
  assert.equal(runtime.store.getState().counter.value, 1);
  assert.equal(requests.length, 8);
  console.log("4. 停止會中止請求；重啟後可處理真正的失敗與重試，計數保持。");
  console.log("第五課驗證通過。");
} finally {
  runtime.stop();
  unsubscribe();
  globalThis.fetch = originalFetch;
  if (originalWindow) Object.defineProperty(globalThis, "window", originalWindow);
  else delete globalThis.window;
}
