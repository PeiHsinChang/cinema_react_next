import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { searchRequested, searchCleared } from "../../store/saga-learning/search";

export default function TaxonSearch() {
  const data = useSelector((state) => state.data);
  const [input, setInput] = useState(data.query);
  const [composing, setComposing] = useState(false);
  const dispatch = useDispatch();
  const loading = data.status === "loading";

  function submit(event) {
    event.preventDefault();
    if (!composing && input.trim()) dispatch(searchRequested(input.trim()));
  }

  return (
    <form onSubmit={submit} aria-label="分類搜尋">
      <label htmlFor="saga-query">輸入分類名稱</label>{" "}
      <input id="saga-query" type="search" value={input}
        onChange={(event) => {
          const value = event.target.value;
          setInput(value);
          if (!value.trim()) dispatch(searchCleared());
        }}
        onCompositionStart={() => setComposing(true)}
        onCompositionEnd={(event) => { setInput(event.currentTarget.value); setComposing(false); }} />
      <button type="submit" disabled={composing || !input.trim()}>搜尋</button>
      <p>輸入後按搜尋；再次搜尋會取代前次工作，清空會取消查詢。</p>
      <p role="status">{loading ? "正在查詢…" : composing ? "請完成選字" : ""}</p>
    </form>
  );
}
