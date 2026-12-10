import Head from "next/head";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import styles from "./scratch-card.module.scss";

const WIDTH = 390;
const HEIGHT = 242;
const REVEAL_FRACTION = 0.42;
const FONT = '"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';

type Point = { x: number; y: number };
type Stroke = { id: number; point: Point };

function paintFoil(context: CanvasRenderingContext2D) {
  const foil = context.createLinearGradient(0, 0, WIDTH, HEIGHT);
  foil.addColorStop(0, "#ded9ea");
  foil.addColorStop(0.48, "#b8b4d0");
  foil.addColorStop(1, "#e3dcf3");
  context.fillStyle = foil;
  context.fillRect(0, 0, WIDTH, HEIGHT);

  context.strokeStyle = "rgba(255, 255, 255, 0.27)";
  context.lineWidth = 2;
  context.beginPath();
  for (let x = -116; x < WIDTH; x += 34) {
    context.moveTo(x + 116, 0);
    context.lineTo(x, HEIGHT);
  }
  context.stroke();

  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = "#101528";
  context.font = `700 43px ${FONT}`;
  context.fillText("刮開這裡", WIDTH / 2, 105);
  context.fillStyle = "#342a51";
  context.font = `700 19px ${FONT}`;
  context.fillText("左右滑動以揭曉獎項", WIDTH / 2, 151);

  context.globalCompositeOperation = "destination-out";
  context.strokeStyle = "#000";
  context.lineCap = "round";
  context.lineJoin = "round";
  context.lineWidth = 48;
}

function getPoint(event: PointerEvent<HTMLButtonElement>): Point {
  const bounds = event.currentTarget.getBoundingClientRect();
  return {
    x: ((event.clientX - bounds.left) / bounds.width) * WIDTH,
    y: ((event.clientY - bounds.top) / bounds.height) * HEIGHT,
  };
}

function ScratchTicket() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const contextRef = useRef<CanvasRenderingContext2D | null>(null);
  const strokeRef = useRef<Stroke | null>(null);
  const lastCheck = useRef(0);
  const foilRef = useRef<HTMLButtonElement>(null);
  const replayRef = useRef<HTMLButtonElement>(null);
  const moveFocus = useRef(false);
  const [started, setStarted] = useState(false);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    (revealed ? replayRef : foilRef).current?.focus({ preventScroll: true });
  }, [revealed]);

  function reveal() {
    strokeRef.current = null;
    setRevealed(true);
  }

  function checkCoverage(context: CanvasRenderingContext2D) {
    const { data } = context.getImageData(0, 0, WIDTH, HEIGHT);
    let cleared = 0;
    for (let alpha = 3; alpha < data.length; alpha += 4) {
      if (data[alpha] < 128) cleared += 1;
    }
    if (cleared >= WIDTH * HEIGHT * REVEAL_FRACTION) reveal();
  }

  function startScratch(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0 || strokeRef.current) return;
    let context = contextRef.current;
    if (!context) {
      context = canvasRef.current?.getContext("2d", { willReadFrequently: true }) ?? null;
      if (!context) {
        reveal();
        return;
      }
      paintFoil(context);
      contextRef.current = context;
      setStarted(true);
    }

    const point = getPoint(event);
    strokeRef.current = { id: event.pointerId, point };
    event.currentTarget.setPointerCapture(event.pointerId);
    context.beginPath();
    context.arc(point.x, point.y, context.lineWidth / 2, 0, 2 * Math.PI);
    context.fill();
  }

  function moveScratch(event: PointerEvent<HTMLButtonElement>) {
    const stroke = strokeRef.current;
    const context = contextRef.current;
    if (stroke?.id !== event.pointerId || !context) return;

    const point = getPoint(event);
    context.beginPath();
    context.moveTo(stroke.point.x, stroke.point.y);
    context.lineTo(point.x, point.y);
    context.stroke();
    stroke.point = point;

    if (event.timeStamp - lastCheck.current >= 90) {
      lastCheck.current = event.timeStamp;
      checkCoverage(context);
    }
  }

  function stopScratch(event: PointerEvent<HTMLButtonElement>) {
    if (strokeRef.current?.id !== event.pointerId) return;
    strokeRef.current = null;
    if (contextRef.current) checkCoverage(contextRef.current);
  }

  function reset() {
    contextRef.current = null;
    lastCheck.current = 0;
    moveFocus.current = true;
    setStarted(false);
    setRevealed(false);
  }

  return (
    <main className={styles.page} lang="zh-Hant">
      <div className={styles.screen}>
        <header className={styles.header}>
          <p className={styles.eyebrow}>午夜場限定</p>
          <h1>電影刮刮樂</h1>
          <p className={styles.description}>
            {revealed ? "你的午夜場獎勵已揭曉" : "刮開票券，揭曉你的電影好禮"}
          </p>
        </header>

        <section className={styles.ticket} aria-labelledby="scratch-ticket-title">
          <h2 id="scratch-ticket-title" className={styles.ticketTitle}>午夜場好禮</h2>
          <div className={styles.perforation} aria-hidden="true" />
          <div className={styles.scratchArea}>
            <div className={styles.prize} aria-live="polite">
              <div aria-hidden={!revealed} className={styles.prizeCopy}>
                <p className={styles.eyebrow}>恭喜中獎</p>
                <p className={styles.amount}>NT$ 100</p>
                <p className={styles.reward}>電影票折抵券</p>
              </div>
            </div>
            {!revealed && (
              <button
                type="button"
                ref={foilRef}
                className={styles.foil}
                aria-label="刮開這裡，或按 Enter 揭曉獎項"
                aria-describedby="scratch-help"
                onPointerDown={startScratch}
                onPointerMove={moveScratch}
                onPointerUp={stopScratch}
                onPointerCancel={stopScratch}
                onLostPointerCapture={stopScratch}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    if (event.repeat) return;
                    moveFocus.current = true;
                    reveal();
                  }
                }}
                onClick={(event) => {
                  if (event.detail === 0) {
                    moveFocus.current = true;
                    reveal();
                  }
                }}
              >
                <span className={styles.foilCopy} hidden={started} aria-hidden="true">
                  <strong>刮開這裡</strong>
                  <small>左右滑動以揭曉獎項</small>
                </span>
                <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} aria-hidden="true" />
              </button>
            )}
          </div>
        </section>

        <footer className={styles.footer}>
          {revealed ? (
            <button type="button" ref={replayRef} className={styles.replay} onClick={reset}>再玩一次</button>
          ) : (
            <p className={styles.prompt}>在刮膜上滑動手指</p>
          )}
          <p id="scratch-help" className={styles.help}>
            {revealed ? "獎項內容為設計示意" : "使用滑鼠時，按住並拖曳刮膜"}
          </p>
        </footer>
      </div>
    </main>
  );
}

export default function ScratchCardPage() {
  return (
    <>
      <Head><title>電影刮刮樂</title></Head>
      <ScratchTicket />
    </>
  );
}
