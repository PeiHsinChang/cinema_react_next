import Head from "next/head";
import Link from "next/link";
import React, { useEffect, useState, useSyncExternalStore } from "react";
import styles from "./index.module.scss";

const pageGroups = [
  {
    title: "電影院",
    pages: [{ href: "/home", title: "電影院首頁" }],
  },
  {
    title: "遊戲與益智",
    pages: [
      { href: "/puzzleGame", title: "拼圖遊戲" },
      { href: "/cardGame", title: "翻牌遊戲" },
      { href: "/scratchoff", title: "刮刮樂" },
      { href: "/scratch-card", title: "電影刮刮樂" },
      { href: "/logicQuestions", title: "邏輯題" },
    ],
  },
  {
    title: "檔案工具",
    pages: [
      { href: "/upload", title: "文字檔讀取" },
      { href: "/uploadFile", title: "名單上傳與抽籤" },
      { href: "/uploadxlsx", title: "Excel 檔案上傳" },
    ],
  },
  {
    title: "網頁工具與示範",
    pages: [
      { href: "/qrcode", title: "QR Code 產生器" },
      { href: "/reCAPTCHA", title: "reCAPTCHA 驗證" },
      { href: "/intersectionObserver", title: "Intersection Observer 示範" },
    ],
  },
  {
    title: "Redux 與 Saga 練習",
    pages: [
      { href: "/redux-learning", title: "Redux 資料查詢" },
      { href: "/redux-learning/summary", title: "Redux 跨頁摘要" },
      { href: "/saga-learning", title: "Redux Saga 練習" },
      { href: "/saga-learning/summary", title: "Saga 搜尋摘要" },
    ],
  },
];

const pageCount = pageGroups.reduce((total, group) => total + group.pages.length, 0);

const subscribeToOrientationSupport = () => () => {};
const getOrientationSupport = () => Boolean(window.DeviceOrientationEvent);
const getServerOrientationSupport = () => true;

export default function Home() {
  const [eventData, setEventData] = useState("");
  const supportsOrientation = useSyncExternalStore(
    subscribeToOrientationSupport,
    getOrientationSupport,
    getServerOrientationSupport
  );

  useEffect(() => {
    const handleOrientation = ({ alpha, beta, gamma }) => {
      setEventData(`alpha:${alpha}, beta:${beta}, gamma:${gamma}`);
    };
    const handleResize = () => {
      var newWidth = window.innerWidth;
      var newHeight = window.innerHeight;
      console.log("newWidth", newWidth);
      console.log("newHeight", newHeight);
    };

    window.addEventListener("deviceorientation", handleOrientation);
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("deviceorientation", handleOrientation);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  return (
    <>
      <Head>
        <title>專案頁面總覽</title>
        <meta name="description" content="瀏覽專案中的遊戲、網頁工具與開發練習。" />
      </Head>

      <main className={styles.main} lang="zh-Hant">
        <header className={styles.header}>
          <h1>專案頁面總覽</h1>
          <p>目前有 {pageCount} 個頁面可瀏覽</p>
        </header>

        <nav className={styles.directory} aria-label="專案頁面">
          {pageGroups.map(({ title, pages }) => (
            <section key={title} className={styles.group}>
              <h2>{title}</h2>
              <ul className={styles.grid} role="list">
                {pages.map(({ href, title }) => (
                  <li key={href}>
                    <Link href={href} className={styles.card} prefetch={false}>
                      <strong>{title}</strong>
                      <code>{href}</code>
                      <span className={styles.arrow} aria-hidden="true">→</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </nav>

        <details className={styles.orientation}>
          <summary>裝置方向偵測</summary>
          <p>{supportsOrientation ? eventData || "等待裝置方向資料…" : "你的瀏覽器不支援裝置方向偵測。"}</p>
        </details>
      </main>
    </>
  );
}
