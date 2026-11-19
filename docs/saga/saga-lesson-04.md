# 第 4 課：用按鈕接上站內 API

## 一個主要觀念

第三課用假函式取得結果；這一課把它換成真的 HTTP 請求。整體順序一樣：送出請求 action → call 取得資料 → put 回報結果 → reducer 更新狀態。

本課新增獨立的 `/saga-learning`，保留 `/redux-learning` 原有實作。暫時手動按搜尋，查詢時停用按鈕，不加入自動搜尋或 takeLatest。

## 先看這兩個地方

[搜尋元件](../../components/saga-learning/TaxonSearch.js) 只管輸入和送出事件：

```js
dispatch(searchRequested(input.trim()))
```

[Saga worker](../../store/saga-learning/sagas.js) 負責查詢：

```js
function* handleSearch(action) {
  try {
    const result = yield call(fetchSearch, action.payload)
    yield put(searchSucceeded(result))
  } catch (error) {
    yield put(searchFailed(error.message))
  }
}
```

`fetchSearch` 使用 `fetch` 呼叫 `/api/redux-learning/taxa?name=...`，由站內 API 查詢 TBN。`URLSearchParams` 負責編碼中文、空白與特殊字元。HTTP 失敗或 API 回報 failed 時拋錯，讓 worker 進入 catch。

[search slice](../../store/saga-learning/search.js) 收到請求 action 就清除舊結果並改成 loading；成功時保存結果，失敗時保存錯誤。空結果仍是 succeeded，只是 items 為空。

## 接線先知道用途就好

- [store](../../store/saga-learning/store.js)：每份 store 建立自己的 middleware；start 啟動 watcher，stop 取消任務。伺服器不啟動 watcher。
- [SagaProvider](../../components/saga-learning/SagaProvider.js)：提供獨立 store；瀏覽器掛載後啟動、卸載時停止。套用新 SSR 資料前停止舊任務，再啟動。
- [頁面](../../pages/saga-learning/index.js)：SSR 直接取得初始資料，不 dispatch 搜尋 action，因此瀏覽器初次掛載不再發一次搜尋。與摘要頁使用同一個頁面元件，透過 Link 換頁保留 Provider 和計數；重新整理建立新 store。

這些是網站所需的接線，第 7 課再詳細拆解。取消任務會阻止舊 worker 回寫，但本課還沒有中止 fetch；第五課才加入 AbortController。

## 先預測，再操作

啟動專案：

```sh
yarn dev
```

開啟 http://localhost:3005/saga-learning，先預測：只改輸入、不按搜尋，會發送請求嗎？

1. 初次顯示 SSR 資料；在 Network 篩選 taxa，初次掛載不應新增瀏覽器搜尋請求。
2. 修改輸入：列表不變；按搜尋後才顯示 loading，再顯示結果。
3. 搜尋不存在的名稱：若 API 回傳空陣列，顯示「查無分類資料」。
4. 在 DevTools 封鎖 `*/api/redux-learning/taxa*` 後搜尋：顯示錯誤；解除封鎖後可以重試。
5. 計數加到 3，搜尋不影響計數。前往摘要頁仍為 3；返回搜尋頁套用新的 SSR 搜尋資料，計數仍保留。

本課空白輸入不送出請求；自動搜尋、清空處理與中文組字的完整流程留待第 6 課。

可以少量修改搜尋按鈕的文字，再觀察按鈕只是入口，實際請求仍在 Saga 呼叫的函式中。

## 理解題

1. 搜尋元件為什麼只 dispatch action，沒有直接呼叫 fetch？
2. API 成功回傳空陣列，應是 succeeded 還是 failed？

## 驗證與進度

2026-11-06：教學者執行 `node scripts/saga/lesson-04.mjs` 通過。使用受控 fetch 驗證成功、空結果、失敗、重試、特殊字元編碼、計數保留、store 隔離、SSR 不啟動、重複 start、停止後舊結果不回寫及重啟。第三課與既有 Redux 第七課腳本也通過。

修改前後 `yarn lint` 均通過，僅有既有頁面的警告；`yarn build` 均編譯成功，但完整 build 被既有 `/reCAPTCHA` 的 RECAPTCHA_KEY 為 undefined 阻擋。

尚未由教學者實測瀏覽器互動、Link 導覽、hydration 或真實 TBN 請求；上述腳本不代表這些檢查已通過。

2026-11-19：學習者已回答空結果為 succeeded，並釐清元件發出需求、Saga 負責非同步請求、reducer 計算狀態的分工；表示沒有問題並要求進入第五課。保留規格中的第四課完成標記。第五課會開放查詢中再次送出搜尋，並加入清空取消功能；本頁記錄第四課當時的操作方式。
