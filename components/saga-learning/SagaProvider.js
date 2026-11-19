import { useEffect, useRef, useState } from "react";
import { Provider } from "react-redux";
import { makeSagaStore } from "../../store/saga-learning/store";
import { hydrateSearch } from "../../store/saga-learning/search";

export default function SagaProvider({ snapshot, children }) {
  const runtime = useRef(null);
  if (!runtime.current) runtime.current = makeSagaStore(snapshot);
  const [applied, setApplied] = useState(snapshot);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const current = runtime.current;
    current.start();
    setReady(true);
    return () => current.stop();
  }, []);

  useEffect(() => {
    if (snapshot && snapshot !== applied) {
      runtime.current.stop();
      runtime.current.store.dispatch(hydrateSearch(snapshot.data));
      runtime.current.start();
    }
    setApplied(snapshot);
  }, [snapshot, applied]);

  return (
    <Provider store={runtime.current.store}>
      <fieldset disabled={!ready} style={{ border: 0, margin: 0, padding: 0, minWidth: 0 }}>
        {(!snapshot || snapshot === applied) ? children : <p role="status">正在套用伺服器資料…</p>}
      </fieldset>
    </Provider>
  );
}
