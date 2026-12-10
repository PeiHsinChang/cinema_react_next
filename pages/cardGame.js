import { useEffect, useState } from "react";
import styles from "./cardGame.module.scss";
import { server } from "../config";
import Modal from "../components/Modal/Modal";
import Image from "next/image";
import Router from "next/router";

/** 快速排序法
 * https://medium.com/schaoss-blog/%E5%89%8D%E7%AB%AF%E4%B8%89%E5%8D%81-06-js-%E8%AB%8B%E4%BD%A0%E5%9C%A8%E6%97%81%E9%82%8A%E7%9A%84%E7%99%BD%E6%9D%BF%E5%AF%AB%E5%80%8B%E5%BF%AB%E9%80%9F%E6%8E%92%E5%BA%8F%E6%BC%94%E7%AE%97%E6%B3%95-8d8ad4903b1c
 */
function quickSort(arr) {
  if (arr.length < 2) return arr;
  const [p, ...ary] = arr;
  const left = [],
    right = [];

  ary.forEach((c) => {
    if (c < p) left.push(c);
    else right.push(c);
  });
  return [...quickSort(left), p, ...quickSort(right)];
}

// const test = quickSort([48, 44, 22, 99, 77, 32]);

const Card = ({ item, index, clickCard, selectedItemsIs2 }) => {
  const clickCardStyle = styles.clickCard;

  return (
    <div
      key={index}
      className={`${styles.card} ${item.isOpen ? clickCardStyle : ""} ${
        item.isMatch ? styles.matchStyle : ""
      }`}
      onClick={() => {
        if (!item.isOpen && !selectedItemsIs2) clickCard(index, item.value);
      }}
    >
      <div
        className={styles.front}
        data-value={item.value}
        data-card-index={index}
      />
      <div className={styles.back}>
        <Image
          src={`/static/OnePiece/${encodeURIComponent(item.filename)}`}
          alt={item.filename}
          fill
          unoptimized
        />
      </div>
    </div>
  );
};

function CardGame({ data }) {
  const [cardsData, setCardsData] = useState(data);
  const [selectData, setSelectData] = useState([]);
  const [openModal, setOpenModal] = useState(false);

  useEffect(() => {
    if (selectData.length !== 2) return;

    const timer = setTimeout(() => {
      const isMatch = selectData[0] === selectData[1];
      const nextCards = cardsData.map((card) =>
        card.isOpen && !card.isMatch
          ? { ...card, isOpen: isMatch, isMatch }
          : card
      );

      setCardsData(nextCards);
      setSelectData([]);
      if (nextCards.every((card) => card.isMatch)) setOpenModal(true);
    }, 1000);

    return () => clearTimeout(timer);
  }, [cardsData, selectData]);

  const clickCard = (index, value) => {
    setCardsData((cards) =>
      cards.map((card, cardIndex) =>
        cardIndex === index ? { ...card, isOpen: true } : card
      )
    );
    setSelectData((selected) => [...selected, value]);
  };

  const closeModal = (e) => {
    // setOpenModal(false);
    Router.reload();
  };

  return (
    <div className={styles.container}>
      <Modal isOpenModal={openModal} closeModalHandler={closeModal}>
        恭喜你闖關完成！
      </Modal>
      <div className={styles.playground}>
        {cardsData.map((item, index) => (
          <Card
            key={index}
            item={item}
            index={index}
            clickCard={clickCard}
            selectedItemsIs2={selectData.length === 2}
          />
        ))}
      </div>
    </div>
  );
}

export async function getServerSideProps() {
  // Fetch data from external API
  // const res = await fetch(`https://.../data`);
  const res = await fetch(`${server}/api/filenames`);
  const filenames = await res.json();
  filenames.sort(() => 0.5 - Math.random());
  const newFilenames = filenames.slice(0, 8);
  let data = newFilenames.map((filename, index) => {
    return { value: index, filename: filename, isOpen: false, isMatch: false };
  });

  let data2 = [...data, ...data];

  data2.sort(() => {
    return 0.5 - Math.random();
  });

  // Pass data to the page via props
  return { props: { data: data2 } };
}

export default CardGame;
