# 第 7 課：Saga 的啟動、停止與 SSR

## 一個主要觀念

前幾課學的是「收到 action 要做什麼」。這一課學的是：**誰負責讓 watcher 開始上班、什麼時候下班？**

答案是頁面的 SagaProvider。它保存這份 store 的 runtime，在瀏覽器掛載後呼叫 start，卸載時呼叫 stop。runtime 包含 store 與啟動、停止的方法，不是另一份狀態。

本課只整理既有接線、增加生命週期驗證，不加入新搜尋功能。

## 先看最重要的幾行

[SagaProvider.js](../../components/saga-learning/SagaProvider.js)：

```js
useEffect(() => {
  const current = runtime.current
  current.start()
  setReady(true)
  return () => current.stop()
}, [])
```

可以讀成：

1. 頁面在瀏覽器掛載後，執行 start，開始監聽。
2. ready 讓輸入控制項可以使用，避免 watcher 尚未啟動就先送出搜尋。
3. React 需要清理這個 effect 時，執行回傳的函式，也就是 stop。

`return () => current.stop()` 是交出清理函式，不是在此刻立刻 stop。`useEffect` 不會在 SSR 執行，所以伺服器只產生畫面與初始狀態，不啟動長駐 watcher。

## store 為什麼要放在 useRef？

```js
const runtime = useRef(null)
if (!runtime.current) runtime.current = makeSagaStore(snapshot)
```

元件可能因輸入、狀態或 props 改變而重新 render。我們希望保留同一份 runtime，而不是每次 render 都建立新 store。useRef 會在同一次元件掛載期間保存它；完整卸載後重新掛載，會建立新的 runtime。

[makeSagaStore](../../store/saga-learning/store.js) 每次呼叫都建立自己的 middleware、store 與 task。不要把它們放在模組最外層共用，否則可能讓不同 SSR 請求或不同 Provider 共用任務與資料。

## start 與 stop 各自做什麼？

```js
function start() {
  if (typeof window === "undefined") return
  if (!task?.isRunning()) task = sagaMiddleware.run(watchSearch)
}
```

- 沒有 window：這裡當作伺服器環境，不啟動。這是環境防護，不是權限檢查。
- `task?.isRunning()`：若 task 存在，就詢問它是否仍在執行。沒有 task 或已停止，才啟動新的 watcher。
- 因此連續 start 兩次，不應讓同一個搜尋 action 觸發兩份 worker。

stop 則取消 task，清除 task 記錄，並在 waiting 或 loading 時把搜尋重設為 idle。取消會傳到 worker，沿用第五課的 finally/abort 中止 fetch；已完成的資料與 counter 不會因此清掉。

這課的清理只有同步 abort，沒有等待非同步清理完成的需求。不要把 task.cancel() 或 task.toPromise() 當作通用的「所有非同步清理都已完成」保證。

## 為什麼 cleanup 後要能重新 start？

在啟用 React Strict Mode 的開發模式，effect 會額外經歷一次：

```text
setup → cleanup → setup
start → stop    → start
```

這是在檢查清理是否能正確對應啟動。如果只做一個「曾經啟動過」的布林值，stop 後卻不允許重啟，第二次 setup 就可能失去監聽。

我們檢查的是「任務現在是否還在跑」，所以停止後可以再啟動。專案目前的 next.config.js 沒有設定 reactStrictMode；腳本會直接模擬這個方法呼叫順序，不宣稱已跑過真實 React Strict Mode。

## 換頁拿到新的 SSR 資料時

假設瀏覽器的舊搜尋 A 還在等待，新頁面已拿到 SSR 資料 B。不能只套用 B，讓 A 的背景工作繼續跑，否則 A 可能稍後回來蓋掉 B。

本課將 Provider 原本的三個步驟收進 `applyServerData`：

```js
applyServerData(data) {
  stop()
  store.dispatch(hydrateSearch(data))
  start()
}
```

先取消舊工作，再更新搜尋資料，最後恢復監聽。只更新 data，不重建 store，因此 counter 保留。

Provider 用 `snapshot !== applied` 辨認是否收到另一份 SSR 快照；這是物件參照比較，不是深層內容比較。第一次 render 已用 snapshot 建立 store，所以不必再套用一次；之後的新快照才交給 applyServerData。

套用完成前，Provider 暫時顯示「正在套用伺服器資料…」，讓搜尋元件用新資料重新掛載。start 只是開始監聽，沒有 dispatch 搜尋，因此不會自己重查 SSR 結果。

## 這個專案的兩種換頁

| 操作 | Provider 與狀態 |
| --- | --- |
| 搜尋頁用 Link 前往 Saga 摘要頁 | 共用同一個 SagaLearning 元件，保留 Provider、store 和任務 |
| 摘要頁用 Link 返回搜尋頁 | 保留 counter，套用返回時取得的新 SSR data，取消舊搜尋 |
| 離開整個 Saga 頁面範圍 | Provider 卸載，stop 取消任務 |
| 完整重新整理 | 新請求、新 Provider、新 store，counter 回到 0 |

摘要頁完整重新整理時沒有搜尋頁的 SSR 初始資料，所以會從預設 idle 狀態開始。store 沒有存在 localStorage，也沒有自動跨重新整理保存。

## 先預測，再操作

先預測：

1. start → stop → start → start，再送一次搜尋，應發出幾個請求？
2. 舊搜尋還在等待時，套用新 SSR 資料，舊搜尋最後回來應不應改變畫面？counter 呢？

執行不連網的受控驗證：

```sh
node scripts/saga/lesson-07.mjs
node scripts/saga/lesson-06.mjs
```

第七課腳本驗證伺服器不啟動 watcher、store 隔離、start/stop 可重複、模擬 setup/cleanup/setup、套用 SSR 時取消計時與請求、舊回應不回寫、計數保留和重啟。刻意讓假 fetch 忽略 abort 後才回傳，確認取消 Saga 本身也能防止舊 worker 寫回。

第四、五課腳本依學習者要求保留原課版本，不為本課修改；目前整體回歸使用第六、七課腳本。

小修改：在瀏覽器把計數加到 3，修改一次搜尋，再比較下面的 Link 與重新整理結果，不需要改搜尋演算法。

## 瀏覽器驗證：這部分不能只靠腳本

執行 `yarn dev`，開啟 http://localhost:3005/saga-learning：

1. **原始 HTML**：檢視網頁原始碼，搜尋 SSR 的分類名稱；應在 HTML 中找到資料，API 本身失敗時則應有 SSR 錯誤提示。這和 DevTools Elements 裡看到的瀏覽器更新後 DOM 不同。
2. **完整載入與 hydration**：主控台沒有 hydration mismatch；Network 篩選 taxa，初次掛載不額外發出同一筆瀏覽器搜尋。
3. **Link 導覽**：計數加到 3，前往摘要頁仍是 3；返回搜尋頁後套用新 SSR 資料，計數保持 3。反覆換頁，下一次輸入仍只發一個搜尋請求。
4. **離頁**：網路降速後搜尋，請求進行中離開整個 Saga 頁面範圍；舊請求應被中止。再次返回可以搜尋。
5. **第六課回歸**：中文組字中不請求、完成後等 500ms；快速輸入只查最後字串；清空立即取消，不查空字串。
6. **重新整理**：counter 回到 0，搜尋頁重新取得 SSR 資料。

真實輸入法、瀏覽器事件、hydration 與 Link 導覽不能從 Node.js runtime 測試推論已通過。

## 理解題

1. 為什麼不能在模組最外層建立一份 store 與 Saga middleware，讓所有 SSR 請求共用？
2. 套用新 SSR data 前，為什麼必須先 stop？為什麼只換 data、不重建整份 store？

## 進度與驗證

2026-11-30：教學者執行第七課 runtime 腳本與第六課回歸腳本通過。第七課腳本模擬生命週期方法呼叫，不是 React 掛載測試，也不是瀏覽器測試。

第三課及既有 Redux 第七課腳本也通過。修改前後 yarn lint 均通過，只有既有頁面警告；yarn build 均編譯成功，但完整 build 仍被既有 /reCAPTCHA 的 RECAPTCHA_KEY 為 undefined 阻擋。尚未實測本課的原始 HTML、瀏覽器完整載入、Link 導覽、真實 Strict Mode effect 重跑與 hydration。

尚待學習者預測、操作、回答及完成上面的瀏覽器檢查；第七課與整體課程不勾選完成。

參考：[React useEffect 與 cleanup](https://react.dev/reference/react/useEffect)、[Saga 任務取消](https://redux-saga.js.org/docs/advanced/TaskCancellation/)。
