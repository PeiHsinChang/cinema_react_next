/**
 * 路徑是"../"
 * */
import "../styles/global.scss";
import Head from "next/head";
import { useEffect, useState } from "react";
import { Provider } from "react-redux";
import { hydrateData } from "../store/redux-learning/data";
import { makeStore } from "../store/redux-learning/store";

function MyApp({ Component, pageProps }) {
  const snapshot = pageProps.initialReduxState;
  const [store] = useState(() => makeStore(snapshot));
  const [appliedSnapshot, setAppliedSnapshot] = useState(snapshot);

  useEffect(() => {
    if (snapshot === appliedSnapshot) return;

    const controller = new AbortController();
    queueMicrotask(() => {
      if (controller.signal.aborted) return;
      if (snapshot) store.dispatch(hydrateData(snapshot.data));
      setAppliedSnapshot(snapshot);
    });
    return () => controller.abort();
  }, [snapshot, appliedSnapshot, store]);

  return (
    <>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      </Head>
      <Provider store={store}>
        {(!snapshot || snapshot === appliedSnapshot) ? (
          <Component {...pageProps} />
        ) : <p role="status">正在套用伺服器資料…</p>}
      </Provider>
    </>
  );
}

export default MyApp;
