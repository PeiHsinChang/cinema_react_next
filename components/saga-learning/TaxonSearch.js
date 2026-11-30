import { useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { searchRequested, searchCleared, searchPaused } from "../../store/saga-learning/search";

export default function TaxonSearch() {
  const data = useSelector((state) => state.data);
  const [input, setInput] = useState(data.query);
  const [composing, setComposing] = useState(false);
  const composingRef = useRef(false);
  const lastQuery = useRef(data.query);
  const dispatch = useDispatch();

  function request(value) {
    const query = value.trim();
    if (query === lastQuery.current) return;
    lastQuery.current = query;
    dispatch(query ? searchRequested(query) : searchCleared());
  }

  return (
    <section aria-label="分類搜尋">
      <label htmlFor="saga-query">輸入分類名稱</label>{" "}
      <input id="saga-query" type="search" value={input}
        aria-describedby="saga-search-help saga-search-status"
        onChange={(event) => {
          const value = event.target.value;
          setInput(value);
          if (!composingRef.current && !event.nativeEvent.isComposing) request(value);
        }}
        onCompositionStart={() => {
          composingRef.current = true;
          setComposing(true);
          lastQuery.current = null;
          dispatch(searchPaused());
        }}
        onCompositionEnd={(event) => {
          composingRef.current = false;
          setComposing(false);
          setInput(event.currentTarget.value);
          request(event.currentTarget.value);
        }} />
      <p id="saga-search-help">停止輸入 500 毫秒後自動查詢；中文選字完成後才開始等待，清空可取消查詢。</p>
      <p id="saga-search-status" role="status">
        {composing ? "請完成選字" : data.status === "waiting" ? "正在等待輸入完成…" : data.status === "loading" ? "正在查詢…" : ""}
      </p>
    </section>
  );
}
