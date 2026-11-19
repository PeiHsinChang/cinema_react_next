import Link from "next/link";
import SagaProvider from "../../components/saga-learning/SagaProvider";
import TaxonSearch from "../../components/saga-learning/TaxonSearch";
import Counter from "../../components/redux-learning/Counter";
import CounterSummary from "../../components/redux-learning/CounterSummary";
import DataSummary from "../../components/redux-learning/DataSummary";
import { fetchTaxa } from "../../store/redux-learning/tbn";

export default function SagaLearning({ initialSagaState, summary = false }) {
  return (
    <SagaProvider snapshot={initialSagaState}>
      <main>
        <h1>第 4 課：{summary ? "Saga 搜尋摘要" : "用 Saga 查詢分類資料"}</h1>
        {!summary && <><Counter /><TaxonSearch key={initialSagaState?.data.query} /></>}
        <CounterSummary />
        <DataSummary />
        <p><Link href={summary ? "/saga-learning" : "/saga-learning/summary"}>
          {summary ? "返回搜尋頁" : "前往摘要頁"}
        </Link></p>
        <p>連結換頁保留計數；重新整理會回到 0。返回搜尋頁會套用新的 SSR 搜尋資料。</p>
      </main>
    </SagaProvider>
  );
}

export async function getServerSideProps() {
  return { props: { initialSagaState: { counter: { value: 0 }, data: await fetchTaxa() } } };
}
