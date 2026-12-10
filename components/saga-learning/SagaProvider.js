import { useEffect, useState } from "react";
import { Provider } from "react-redux";
import { makeSagaStore } from "../../store/saga-learning/store";

export default function SagaProvider({ snapshot, children }) {
  const [runtime] = useState(() => makeSagaStore(snapshot));
  const [applied, setApplied] = useState(snapshot);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    runtime.start();
    queueMicrotask(() => {
      if (!controller.signal.aborted) setReady(true);
    });
    return () => {
      controller.abort();
      runtime.stop();
    };
  }, [runtime]);

  useEffect(() => {
    if (snapshot === applied) return;

    const controller = new AbortController();
    queueMicrotask(() => {
      if (controller.signal.aborted) return;
      if (snapshot) runtime.applyServerData(snapshot.data);
      setApplied(snapshot);
    });
    return () => controller.abort();
  }, [snapshot, applied, runtime]);

  return (
    <Provider store={runtime.store}>
      <fieldset disabled={!ready} style={{ border: 0, margin: 0, padding: 0, minWidth: 0 }}>
        {(!snapshot || snapshot === applied) ? children : <p role="status">正在套用伺服器資料…</p>}
      </fieldset>
    </Provider>
  );
}
