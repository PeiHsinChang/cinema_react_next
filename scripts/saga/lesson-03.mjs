import assert from "node:assert/strict";
import { configureStore, createAction } from "@reduxjs/toolkit";
import createSagaMiddleware from "redux-saga";
import { call, put, takeEvery } from "redux-saga/effects";

const lessonRequested = createAction("sagaLesson/requested");
const lessonSucceeded = createAction("sagaLesson/succeeded");
const lessonFailed = createAction("sagaLesson/failed");

async function fakeLoadLesson(name) {
  await Promise.resolve();
  if (name === "失敗") {
    throw new Error("這次故意失敗");
  }
  return `學習內容：${name}`;
}

function* handleLesson(action) {
  try {
    const result = yield call(fakeLoadLesson, action.payload);
    yield put(lessonSucceeded(result));
  } catch (error) {
    yield put(lessonFailed(error.message));
  }
}

function* watchLesson() {
  yield takeEvery(lessonRequested.type, handleLesson);
}

const initialState = { status: "idle", data: null, error: null };

function reducer(state = initialState, action) {
  switch (action.type) {
    case lessonRequested.type:
      return { status: "loading", data: null, error: null };
    case lessonSucceeded.type:
      return { status: "succeeded", data: action.payload, error: null };
    case lessonFailed.type:
      return { status: "failed", data: null, error: action.payload };
    default:
      return state;
  }
}

const sagaMiddleware = createSagaMiddleware();
const store = configureStore({
  reducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(sagaMiddleware),
});

function waitForResult() {
  return new Promise((resolve, reject) => {
    const unsubscribe = store.subscribe(() => {
      const state = store.getState();
      if (state.status === "succeeded" || state.status === "failed") {
        clearTimeout(timeout);
        unsubscribe();
        resolve(state);
      }
    });
    const timeout = setTimeout(() => {
      unsubscribe();
      reject(new Error("等待結果逾時"));
    }, 1000);
  });
}

const task = sagaMiddleware.run(watchLesson);
try {
  for (const name of ["call 與 put", "失敗", "再試一次"]) {
    const completed = waitForResult();
    store.dispatch(lessonRequested(name));
    console.log("送出後：", store.getState());
    assert.deepEqual(store.getState(), {
      status: "loading", data: null, error: null,
    });

    const state = await completed;
    console.log("完成後：", state);
    assert.deepEqual(state, name === "失敗"
      ? { status: "failed", data: null, error: "這次故意失敗" }
      : { status: "succeeded", data: `學習內容：${name}`, error: null });
  }
  console.log("驗證通過：成功、失敗，以及失敗後仍可接收下一次 action。");
} finally {
  task.cancel();
  await task.toPromise();
}
