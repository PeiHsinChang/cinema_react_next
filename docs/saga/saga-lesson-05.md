# 第 5 課：只採用最新搜尋

## 一個主要觀念

搜尋 A 還沒完成，又送出搜尋 B，我們希望只採用 B。這一課仍按按鈕搜尋，先不加入自動搜尋或 debounce。

第二課的 `takeEvery` 是「每次都做」；本課改成 `takeLatest`：**每次收到符合的 action，取消上一份尚未結束的 worker，再啟動新 worker。** watcher 本身仍繼續監聽。

```text
送出 A → A 等待資料
送出 B → 取消 A 的 worker，啟動 B
B 完成 → 顯示 B
A 即使晚回來，也不再由舊 worker 寫入 store
```

不是等全部查完再挑最後一筆，也不是依回應到達的順序決定結果。

## 先看 watcher

[sagas.js](../../store/saga-learning/sagas.js) 原本是：

```js
yield takeEvery(searchRequested.type, handleSearch)
```

現在是：

```js
yield takeLatest(
  [searchRequested.type, searchCleared.type],
  handleSearch
)
```

陣列表示監聽這兩種 action。新的搜尋會取代舊搜尋；清空也會取消舊搜尋，但新 worker 看見清空 action 就直接 return，不發出請求。

## 再看 worker：取消工作和中止請求

```js
function* handleSearch(action) {
  if (action.type === searchCleared.type) return
  const controller = new AbortController()
  try {
    const result = yield call(fetchSearch, action.payload, controller.signal)
    yield put(searchSucceeded(result))
  } catch (error) {
    yield put(searchFailed(error.message))
  } finally {
    if (yield cancelled()) controller.abort()
  }
}
```

分成三個小觀念讀：

1. `new AbortController()`：為這一次請求準備一個中止控制器。每份 worker 各用自己的控制器。
2. `controller.signal`：傳給 fetch，讓它能收到中止訊號。`fetchSearch` 裡實際使用 `fetch(url, { signal })`。
3. `finally`：工作成功、失敗或被取消時，都會進入。`yield cancelled()` 用來問 middleware「這份工作是不是被取消？」；是的話才呼叫 `controller.abort()`。

**`takeLatest` 取消的是 Saga 工作，`abort()` 中止的是瀏覽器的 fetch。** 只取消 Saga，就能阻止那份 worker 繼續 put 舊結果；加上 abort，才會通知瀏覽器中止請求或讀取回應。

Saga 被取消時會跳進 finally，不是把取消當成一般錯誤丟進這裡的 catch。因此取消不會發出 `searchFailed`；真正的網路或 API 錯誤仍會進入 catch。

瀏覽器中止請求，不代表站內 API 已送出的上游 TBN 請求也一定一起停止。

## 畫面上的變化

- [搜尋元件](../../components/saga-learning/TaxonSearch.js) 在查詢期間仍可輸入和按搜尋，才能送出取代舊工作的 action。只有「修改文字」還不會啟動新搜尋，要按搜尋才會取代。
- 清空或輸入全空白，立即 dispatch `searchCleared()`；[reducer](../../store/saga-learning/search.js) 清除資料、回到 idle，watcher 取消舊工作。
- 離開整個 Saga 頁面時，Provider 的 stop 會取消 watcher 和正在等待的 worker，worker 的 finally 會中止 fetch。前往同一份 Provider 下的摘要頁則會保留任務與 store。
- 計數器仍獨立運作。中文組字、500ms debounce 與自動搜尋留到第六課。

## 先預測，再操作

先預測：A 還在等待時送出 B，B 先完成、A 後完成，最後顯示誰？如果等待期間清空，應顯示 failed 還是 idle？

先用不連網的受控腳本觀察：

```sh
node scripts/saga/lesson-05.mjs
```

腳本刻意讓 A 忽略中止訊號，直到 B 完成後才回傳，驗證舊結果仍不能覆蓋 B；也另外模擬會遵守 signal 的 fetch，檢查中止時不會出現 failed。

再執行 `yarn dev`，開啟 http://localhost:3005/saga-learning：

1. 開啟 Network 並使用網路降速，輸入 A 名稱後按搜尋。
2. 在它完成前換成 B 名稱，再按搜尋；觀察舊請求是否取消，最後列表是否對應 B。
3. 等待搜尋時清空輸入：狀態應回到 idle，沒有錯誤，也沒有空字串的搜尋請求。
4. 等待搜尋時離開整個 Saga 頁面：舊請求應中止。摘要頁共用 Provider，不是這項離頁測試的目的地。

網路降速不保證真實 API 必定出現 A 慢 B 快的順序；腳本才是這個順序的可重複驗證。

小修改：可以暫時把 `takeLatest` 改成 `takeEvery`，並同步修改 import，再執行腳本觀察第一組斷言失敗。完成後改回來；這能比較兩者對「舊工作」的處理。

## 理解題

1. `takeLatest` 取消上一份 Saga 工作，是否等於 fetch 會自動中止？本課哪一行負責中止它？
2. A 比 B 晚回來，為什麼 A 不會覆蓋 B？

## 驗證與進度

2026-11-19：教學者執行第五課腳本通過：A 晚回來不覆蓋 B、signal 中止、取消不報失敗、清空不新增請求、停止與重啟、真實失敗後重試及計數保留。第四課腳本回歸通過。

第三課與既有 Redux 第七課腳本也通過。修改前後 yarn lint 均通過，僅有既有頁面警告；yarn build 均編譯成功，但完整 build 仍被既有 /reCAPTCHA 的 RECAPTCHA_KEY 為 undefined 阻擋。未實測瀏覽器互動或真實網路中止；腳本驗證的是受控 fetch 與中止訊號。

2026-11-19：學習者正確回答兩題，理解 signal/abort 與 Saga 取消的分工，以及 takeLatest 取消未完成的舊 worker；理解題通過，要求進入第六課。自行操作結果尚未明確回報，保留操作待確認。本頁記錄第五課當時的按鈕操作；第六課會改成自動搜尋。

參考：[Saga 官方任務取消說明](https://redux-saga.js.org/docs/advanced/TaskCancellation/)、[官方 takeLatest API](https://redux-saga.js.org/docs/api/#takelatestpattern-saga-args)。
