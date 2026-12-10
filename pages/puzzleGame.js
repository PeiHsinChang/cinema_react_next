import { useState } from "react";
import styles from "./PuzzleGame.module.scss";

const gridSize = 3;

function sumCompletedLine(numbers) {
  return numbers.every(Boolean) ? numbers.reduce((sum, number) => sum + number, 0) : 0;
}

const PuzzleGame = () => {
  const [boxNumbers, setBoxNumbers] = useState(() => Array(gridSize ** 2).fill(0));
  const rowSum = Array.from({ length: gridSize }, (_, index) =>
    sumCompletedLine(boxNumbers.slice(index * gridSize, (index + 1) * gridSize))
  );
  const columnSum = Array.from({ length: gridSize }, (_, index) =>
    sumCompletedLine(boxNumbers.filter((_, boxIndex) => boxIndex % gridSize === index))
  );

  function selectBox(index) {
    setBoxNumbers((numbers) => {
      if (numbers[index]) return numbers;
      const nextNumber = numbers.filter(Boolean).length + 1;
      return numbers.map((number, boxIndex) => boxIndex === index ? nextNumber : number);
    });
  }

  return (
    <div className={styles.container}>
      <div className={styles.containerByRow}>
        <div className={styles.boxWrapper}>
          {boxNumbers.map((item, boxIndex) => {
            return (
              <div
                id={`box${boxIndex}`}
                className={`${styles.box}`}
                key={`box${boxIndex}`}
                onClick={() => selectBox(boxIndex)}
              >
                <div className={`${styles.yellow}`}>{item ? item : ""}</div>
              </div>
            );
          })}
        </div>
        <div className={styles.rowSumWrapper}>
          {rowSum.map((item, rowSumIndex) => {
            return (
              <div
                id={`rowSum${rowSumIndex}`}
                key={`rowSum${rowSumIndex}`}
                className={`${styles.box} ${styles.orange}`}
              >
                <div className={`${styles.orange}`}>{item ? item : ""}</div>
              </div>
            );
          })}
        </div>
      </div>
      <div className={styles.containerByRow}>
        <div className={styles.columnSumWrapper}>
          {columnSum.map((item, columnSumIndex) => {
            return (
              <div
                id={`columnSum${columnSumIndex}`}
                key={`columnSum${columnSumIndex}`}
                className={styles.box}
              >
                <div className={`${styles.green}`}>{item ? item : ""}</div>
              </div>
            );
          })}
          <div className={styles.box}></div>
        </div>
      </div>
    </div>
  );
};

export default PuzzleGame;
