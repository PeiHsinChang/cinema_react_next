import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { searchRequested } from "../../store/saga-learning/search";

export default function TaxonSearch() {
  const data = useSelector((state) => state.data);
  const [input, setInput] = useState(data.query);
  const [composing, setComposing] = useState(false);
  const dispatch = useDispatch();
  const loading = data.status === "loading";

  function submit(event) {
    event.preventDefault();
    if (!loading && !composing && input.trim()) dispatch(searchRequested(input.trim()));
  }

  return (
    <form onSubmit={submit} aria-label="分類搜尋">
      <label htmlFor="saga-query">輸入分類名稱</label>{" "}
      <input id="saga-query" type="search" value={input} disabled={loading}
        onChange={(event) => setInput(event.target.value)}
        onCompositionStart={() => setComposing(true)}
        onCompositionEnd={(event) => { setInput(event.currentTarget.value); setComposing(false); }} />
      <button type="submit" disabled={loading || composing || !input.trim()}>搜尋</button>
      <p>輸入後按搜尋；本課不會自動查詢。</p>
      <p role="status">{loading ? "正在查詢…" : composing ? "請完成選字" : ""}</p>
    </form>
  );
}
