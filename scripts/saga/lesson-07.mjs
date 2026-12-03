import assert from "node:assert/strict";
import { makeSagaStore } from "../../store/saga-learning/store.js";
import { searchRequested } from "../../store/saga-learning/search.js";
import { increment } from "../../store/redux-learning/counter.js";

const originalFetch = globalThis.fetch;
const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
const runtimes = [];
const requests = [];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const flush = () => new Promise((resolve) => setImmediate(resolve));
const data = (query) => ({ items: [{ taxonUUID: query, vernacularName: query }],
  total: 1, query, status: "succeeded", error: null });

function makeRuntime(query) {
  const runtime = makeSagaStore({ counter: { value: 0 }, data: data(query) });
  runtimes.push(runtime);
  return runtime;
}

let onRequest;
function nextRequest(runtime, query) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      onRequest = null;
      reject(new Error(`等待 ${query} 逾時`));
    }, 1500);
    onRequest = (request) => {
      clearTimeout(timer);
      onRequest = null;
      assert.equal(request.query, query);
      resolve(request);
    };
    runtime.store.dispatch(searchRequested(query));
  });
}

try {
  delete globalThis.window;
  globalThis.fetch = (url, { signal }) => new Promise((resolve) => {
    const query = new URL(url, "http://localhost").searchParams.get("name");
    const request = { query, signal, finish() {
      resolve({ ok: true, json: async () => data(query) });
    } };
    requests.push(request);
    if (onRequest) onRequest(request);
  });

  const serverA = makeRuntime("SSR A");
  const serverB = makeRuntime("SSR B");
  serverA.start();
  serverA.start();
  serverA.store.dispatch(searchRequested("伺服器不監聽"));
  await sleep(550);
  assert.equal(requests.length, 0);
  assert.deepEqual(serverB.store.getState().data, data("SSR B"));
  console.log("1. 伺服器呼叫 start 不會啟動 watcher；兩份 SSR store 互不污染。");

  globalThis.window = {};
  const browser = makeRuntime("初始 SSR");
  const other = makeRuntime("另一份 store");
  browser.start();
  browser.stop();
  browser.start();
  browser.start();
  await sleep(550);
  assert.equal(requests.length, 0);
  assert.deepEqual(browser.store.getState().data, data("初始 SSR"));
  browser.store.dispatch(increment());
  browser.store.dispatch(increment());
  browser.store.dispatch(increment());
  const first = await nextRequest(browser, "第一次搜尋");
  first.finish();
  await flush();
  assert.equal(requests.length, 1);
  assert.deepEqual(browser.store.getState().data, data("第一次搜尋"));
  assert.deepEqual(other.store.getState().data, data("另一份 store"));
  console.log("2. 模擬 setup → cleanup → setup，再重複 start，一次搜尋只有一個請求。");

  const old = await nextRequest(browser, "換頁前的舊請求");
  browser.applyServerData(data("換頁 SSR"));
  assert.equal(old.signal.aborted, true);
  assert.deepEqual(browser.store.getState().data, data("換頁 SSR"));
  old.finish();
  await flush();
  assert.deepEqual(browser.store.getState().data, data("換頁 SSR"));
  assert.equal(browser.store.getState().counter.value, 3);
  await sleep(550);
  assert.equal(requests.length, 2);
  console.log("3. 套用新 SSR 前取消舊請求；舊回應不覆蓋快照，計數保持 3，也不自動重查。");

  browser.store.dispatch(searchRequested("等待中換頁"));
  browser.applyServerData(data("第二份 SSR"));
  await sleep(550);
  assert.equal(requests.length, 2);
  assert.deepEqual(browser.store.getState().data, data("第二份 SSR"));

  const leaving = await nextRequest(browser, "離頁中的請求");
  browser.stop();
  browser.stop();
  const stopped = browser.store.getState();
  assert.equal(leaving.signal.aborted, true);
  assert.equal(stopped.data.status, "idle");
  leaving.finish();
  await flush();
  assert.equal(browser.store.getState(), stopped);
  console.log("4. SSR 套用取消計時；離頁停止可重複呼叫，晚回應不寫入 store。");

  browser.start();
  const restarted = await nextRequest(browser, "重啟搜尋");
  restarted.finish();
  await flush();
  assert.deepEqual(browser.store.getState().data, data("重啟搜尋"));
  assert.equal(browser.store.getState().counter.value, 3);
  assert.equal(requests.length, 4);
  console.log("5. cleanup 後仍能重啟搜尋。第七課 runtime 驗證通過。");
} finally {
  for (const runtime of runtimes) runtime.stop();
  globalThis.fetch = originalFetch;
  if (originalWindow) Object.defineProperty(globalThis, "window", originalWindow);
  else delete globalThis.window;
}
