# 第 6 課：500ms debounce 與中文選字

## 一個主要觀念

這課拿掉搜尋按鈕：**每次輸入立即取消舊工作；最新的工作等 500 毫秒，才開始查詢。** 這叫 debounce（防抖），讓快速連續輸入只查最後的字串。

```text
輸入 A   → 開始等 500ms
100ms 後輸入 AB → 取消 A，重新等 500ms
100ms 後輸入 ABC → 取消 AB，重新等 500ms
之後沒再輸入 → ABC 等滿 500ms → 呼叫 API
```

不是「每隔 500ms 查一次」，而是「最後一次有效輸入後，等滿 500ms 才查」。

## Saga 只多幾個步驟

在 [sagas.js](../../store/saga-learning/sagas.js) 的 worker 裡，查詢前加上：

```js
try {
  yield delay(500)
  yield put(searchStarted())
  const result = yield call(fetchSearch, action.payload, controller.signal)
  yield put(searchSucceeded(result))
}
```

- `yield delay(500)`：請 middleware 等待 500 毫秒。它不會卡住整個網站，其他工作仍能繼續。
- `searchRequested` 讓狀態變成 waiting，`searchStarted` 才改成 loading，區分「等輸入」和「正在查詢」。
- `takeLatest` 沿用第五課。新的 action 一到，前一份 worker 會被取消，包含它正在等待的 delay 或 call。

所以新輸入要**立即 dispatch**，不能在元件先等 500ms 才 dispatch。否則等待期間舊請求還有機會寫回結果。計時放在會被 takeLatest 取消的 worker 裡。

本課直接清除舊列表，避免把前次結果誤當成新查詢的結果。等待與查詢期間顯示不同提示；成功回傳後才顯示新列表。

## 中文選字為什麼要另外處理？

輸入中文時，畫面上可能先有注音、拼音或尚未選好的字。這些不是使用者最後要查的內容。

[TaxonSearch.js](../../components/saga-learning/TaxonSearch.js) 的流程是：

1. `onCompositionStart`：開始組字，立即送出 `searchPaused()`，取消舊計時或請求，清除結果。
2. `onChange`：更新輸入框；若仍在組字，不送出搜尋 action。
3. `onCompositionEnd`：取得最後選好的文字，送出搜尋 action，從這時開始等 500ms。

`composing` state 負責顯示「請完成選字」；`composingRef.current` 讓事件處理函式立即知道是否在組字，不必等 React 重新 render。另檢查事件的 `isComposing`。

`lastQuery` 記錄上一次送出的查詢，避免完成選字後緊接著的相同 change 事件重複派送。組字開始時將它重設，讓完成選字後即使文字和先前相同，也能重新搜尋。

這些 ref 是輸入事件的小記錄，不是另一份搜尋結果 store。

## 清空與首次載入

清空或輸入全空白，立即 dispatch `searchCleared()`，狀態回到 idle，取消計時或請求，不等 500ms，也不呼叫 API。

元件沒有在掛載時 dispatch 搜尋，只在使用者輸入或完成選字時派送，因此初次 SSR 資料不會在 hydration 後自動重查。

stop 現在同時處理 waiting 和 loading，離開整個 Saga 頁面時，尚未到期的計時也會被取消。摘要頁仍共用 Provider，保留工作與 store；生命週期在第七課再完整拆解。

## 先預測，再操作

先預測：

1. 每隔 100ms 輸入 A、AB、ABC，最後會查幾次、查哪一個？
2. 已等了 400ms，此時開始中文組字，再過 100ms 會發出原本的請求嗎？

執行受控腳本，不連網：

```sh
node scripts/saga/lesson-06.mjs
```

腳本驗證計時、取消、特殊字元編碼及組字 action 的流程；它沒有模擬真實輸入法或 DOM 事件順序。

再執行 `yarn dev`，開啟 http://localhost:3005/saga-learning：

1. Network 篩選 taxa，初次載入不應多出瀏覽器搜尋請求。
2. 快速輸入英文或貼上文字：停止輸入後約 500ms 才請求，只查最後的名稱。
3. 使用平常的中文輸入法，慢慢組字超過 500ms：選字期間不請求，完成選字後才等 500ms；確認沒有重複請求。
4. 請求進行中再次組字或輸入：舊請求應被中止，舊列表不應冒充新結果。
5. 等待和請求期間分別清空：立即回 idle，沒有空字串請求；搜尋含 `&`、空白或中文時，Network 中的 name 應保持完整。
6. 計數加到 3，搜尋後仍為 3；離開整個 Saga 頁面後，舊工作不再寫回。

可將 `delay(500)` 暫時改成 `delay(1000)`，感受停頓時間的差別，再改回 500。腳本以 500ms 為基準，修改期間先用頁面觀察。

依學習者要求，第四、五課腳本保留各課原本的版本，不加入第六課的等待邏輯。它們引用共用的搜尋實作，因此不能直接用來驗證目前第六課的 waiting 與 debounce 行為；目前請執行 lesson-06.mjs。舊教材的按鈕描述保留為當時的課程紀錄。

## 理解題

1. 為什麼每次輸入要立即 dispatch，卻把 delay 放在 Saga worker 裡？
2. 中文組字開始時，為什麼除了不發新搜尋，還要取消舊工作？

## 進度與驗證

2026-11-19：教學者執行第六課腳本通過，驗證啟動不重查 SSR、快速輸入只查最後字串、500ms 等待、新輸入立即中止舊請求、舊結果不回寫、清空取消計時、組字開始 action 取消計時與請求、完成後重新查詢、計數保留與 stop 取消等待。第四、五課腳本曾在配合 debounce 調整後回歸通過，之後依學習者要求還原為原課程版本；此紀錄不表示還原後能在第六課實作上通過。

第三課與既有 Redux 第七課腳本也通過。修改前後 yarn lint 均通過，只有既有頁面警告；yarn build 均編譯成功，但完整 build 仍被既有 /reCAPTCHA 的 RECAPTCHA_KEY 為 undefined 阻擋。

未由教學者實測瀏覽器輸入法、事件順序、hydration 或真實 API；上述項目仍須依操作步驟確認。

2026-11-30：學習者已回答理解題，並經補充後理解「立即 dispatch 取消舊工作、delay 放在 worker」，以及中文組字開始時取消舊工作，表示理解並要求進入第七課。保留規格中現有第六課完成標記；瀏覽器驗證仍列入第七課整體檢查，不宣稱教學者已實測。

參考：[Saga 官方 debounce 範例](https://redux-saga.js.org/docs/recipes/#debouncing)、[delay API](https://redux-saga.js.org/docs/api/#delayms-val)。
