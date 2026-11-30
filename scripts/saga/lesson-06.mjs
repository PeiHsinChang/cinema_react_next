import assert from "node:assert/strict";
import { makeSagaStore } from "../../store/saga-learning/store.js";
import { searchRequested, searchCleared, searchPaused } from "../../store/saga-learning/search.js";
import { increment } from "../../store/redux-learning/counter.js";

const originalFetch = globalThis.fetch;
const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
const initialData = { items: [{ taxonUUID: "SSR" }], total: 1, query: "SSR",
  status: "succeeded", error: null };
const runtime = makeSagaStore({ counter: { value: 0 }, data: initialData });
const requests = [];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const flush = () => new Promise((resolve) => setImmediate(resolve));

function nextRequest() {
  const count = requests.length;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("等待請求逾時")), 1500);
    onRequest = () => {
      clearTimeout(timer);
      assert.equal(requests.length, count + 1);
      onRequest = null;
      resolve(requests.at(-1));
    };
  });
}
let onRequest;

try {
  globalThis.window = {};
  globalThis.fetch = (url, { signal }) => new Promise((resolve) => {
    const query = new URL(url, "http://localhost").searchParams.get("name");
    const request = { query, signal, time: performance.now(), finish() {
      resolve({ ok: true, json: async () => ({ items: [{ taxonUUID: query }], total: 1,
        query, status: "succeeded", error: null }) });
    } };
    requests.push(request);
    if (onRequest) onRequest();
  });
  runtime.start();
  await sleep(550);
  assert.equal(requests.length, 0);
  assert.deepEqual(runtime.store.getState().data, initialData);
  console.log("1. 啟動 watcher 不會自動重查 SSR 資料。");

  runtime.store.dispatch(increment());
  const latest = nextRequest();
  runtime.store.dispatch(searchRequested("A"));
  await sleep(100);
  runtime.store.dispatch(searchRequested("AB"));
  await sleep(100);
  const started = performance.now();
  runtime.store.dispatch(searchRequested("ABC & 中文"));
  assert.equal(requests.length, 0);
  assert.equal(runtime.store.getState().data.status, "waiting");
  assert.deepEqual(runtime.store.getState().data.items, []);
  const abc = await latest;
  assert.equal(abc.query, "ABC & 中文");
  assert.ok(abc.time - started >= 480);
  assert.equal(runtime.store.getState().data.status, "loading");
  assert.equal(requests.length, 1);
  console.log("2. 快速輸入只查最後一個字串，等待期間沒有冒用舊結果。");

  runtime.store.dispatch(searchRequested("下一筆"));
  assert.equal(abc.signal.aborted, true);
  assert.equal(runtime.store.getState().data.status, "waiting");
  abc.finish();
  await flush();
  assert.equal(runtime.store.getState().data.query, "下一筆");
  assert.equal(runtime.store.getState().data.status, "waiting");
  runtime.store.dispatch(searchCleared());
  await sleep(550);
  assert.equal(requests.length, 1);
  assert.equal(runtime.store.getState().data.status, "idle");
  console.log("3. 新輸入立即中止舊請求；清空取消尚未到期的計時。");

  runtime.store.dispatch(searchRequested("選字前"));
  await sleep(100);
  runtime.store.dispatch(searchPaused());
  await sleep(550);
  assert.equal(requests.length, 1);
  const selected = nextRequest();
  runtime.store.dispatch(searchRequested("攀蜥"));
  const chinese = await selected;
  assert.equal(chinese.query, "攀蜥");
  runtime.store.dispatch(searchPaused());
  assert.equal(chinese.signal.aborted, true);
  chinese.finish();
  await flush();
  assert.equal(runtime.store.getState().data.status, "idle");
  console.log("4. 模擬組字開始的 action：取消計時與請求；完成選字後可重新等待並查詢。");

  const done = nextRequest();
  runtime.store.dispatch(searchRequested("完成"));
  (await done).finish();
  await flush();
  assert.equal(runtime.store.getState().data.query, "完成");
  assert.equal(runtime.store.getState().data.status, "succeeded");
  assert.equal(runtime.store.getState().counter.value, 1);

  runtime.store.dispatch(searchRequested("離開前"));
  runtime.stop();
  await sleep(550);
  assert.equal(requests.length, 3);
  assert.equal(runtime.store.getState().data.status, "idle");
  console.log("5. 完成後顯示結果、計數不變；離頁取消等待。第六課流程驗證通過。");
} finally {
  runtime.stop();
  globalThis.fetch = originalFetch;
  if (originalWindow) Object.defineProperty(globalThis, "window", originalWindow);
  else delete globalThis.window;
}
