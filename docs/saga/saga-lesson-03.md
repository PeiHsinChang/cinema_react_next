# 第 3 課：call 與 put

本課只使用 [獨立腳本](../../scripts/saga/lesson-03.mjs)，不接真實 API、不修改網站。

## 一個主要觀念

第二課的 Saga 只印出訊息。這一課讓 Saga 取得假資料，再送出 action，由 reducer 更新狀態。

先記兩句話：

- `yield call(函式, 參數)`：請 middleware 呼叫函式；如果回傳 Promise，就等結果，再讓 Saga 繼續。
- `yield put(action)`：請 middleware 把 action dispatch 到 store。

```js
function* handleLesson(action) {
  try {
    const result = yield call(fakeLoadLesson, action.payload)
    yield put(lessonSucceeded(result))
  } catch (error) {
    yield put(lessonFailed(error.message))
  }
}
```

先只看這個 worker，其他接線沿用第二課。

1. `action.payload` 是這次要學的名稱，例如「call 與 put」。
2. `call(fakeLoadLesson, action.payload)` 交出呼叫指令，middleware 才實際執行 `fakeLoadLesson(action.payload)`。這裡傳的是函式，不要寫成 `call(fakeLoadLesson(...))`。
3. Promise 成功後，middleware 把回傳值交回來，存進 `result`，不用自己呼叫 `next(result)`。
4. `lessonSucceeded(result)` 建立 action，`put` 請 middleware 送出它。
5. reducer 收到成功 action，回傳包含結果的新狀態。

若假函式拋錯，流程會進入 `catch`，改送失敗 action，由 reducer 保存錯誤訊息。

完整流程是：

```text
dispatch 請求 action → reducer 設為 loading
                    → watcher 啟動 worker
                    → call 取得假資料
                    → put 成功或失敗 action
                    → reducer 更新狀態，store 保存
```

watcher 負責「聽到哪個事件要開始工作」；worker 負責「開始後要做哪些事」。取得資料放在 worker，reducer 只根據 action 計算狀態。

## 先預測，再操作

腳本的 `fakeLoadLesson` 是假的非同步函式：一般名稱會成功，名稱等於「失敗」時會拋錯，沒有發出網路請求。

先預測三次請求各自的 `status`、`data`、`error`：

1. 傳入「call 與 put」。
2. 傳入「失敗」。
3. 失敗後，再傳入「再試一次」。watcher 還能接收嗎？

```sh
node scripts/saga/lesson-03.mjs
```

每次先印出 loading 狀態，再印出完成狀態。可以把第一個名稱換成你想學的內容，再執行一次。

腳本下半部的 `waitForResult` 和斷言只是驗證工具：訂閱 store，等待成功或失敗狀態，並檢查結果。本課先不用學會寫這個工具；它不是 Saga 的必要寫法。

## 理解題與進度

1. `put(lessonSucceeded(result))` 與元件裡的 `dispatch(lessonSucceeded(result))`，目的有什麼相同之處？
2. `call` 拿到結果後，是 Saga 直接改 state，還是 reducer 根據 action 更新狀態？

學習者已回答理解題，並釐清 put 與 dispatch 都用來送出 action，reducer 負責計算新狀態；表示沒有問題並要求進入第四課。自行操作結果未明確回報，仍保留操作待確認。

2026-11-06 教學者實測：腳本正常結束，三次請求均先進入 loading，再依序得到 succeeded、failed、succeeded；狀態斷言全部通過。網站未變更，未執行網站 lint/build。

參考：[官方 put 說明](https://redux-saga.js.org/docs/basics/DispatchingActions/)、[官方錯誤處理說明](https://redux-saga.js.org/docs/basics/ErrorHandling/)。
