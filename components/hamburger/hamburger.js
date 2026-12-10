import styles from "./hamburger.module.scss";

const Hamburger = ({ isOpenModal = false }) => (
  <span className={styles.hamburgerContainer} aria-hidden="true">
    <span className={isOpenModal ? styles.cross : styles.hamburger} />
  </span>
);

export default Hamburger;
