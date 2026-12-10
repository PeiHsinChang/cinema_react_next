import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import logo1 from "../../static/logo/logo_1.png";
import Hamburger from "../hamburger/hamburger";
import styles from "./header.module.scss";

const navData = [
  { title: "熱門推薦", href: "/home#recommendations" },
  { title: "相關訊息", href: "/home#information" },
  { title: "專案頁面總覽", href: "/" },
];

const NavigationBar = () => {
  const [openMenu, setOpenMenu] = useState(false);

  return (
    <header>
      <nav className={styles.nav} aria-label="電影院導覽">
        <Link href="/" className={styles.WebLogo}>
          <Image
            src={logo1}
            alt="回到專案頁面總覽"
            fill
            sizes="130px"
            style={{ objectFit: "contain" }}
          />
        </Link>
        <ul className={styles.navMenu}>
          {navData.map(({ href, title }) => (
            <li key={href}>
              <Link href={href}>{title}</Link>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className={styles.menuToggle}
          aria-label={openMenu ? "關閉導覽選單" : "開啟導覽選單"}
          aria-expanded={openMenu}
          aria-controls="panel"
          onClick={() => setOpenMenu(!openMenu)}
        >
          <Hamburger isOpenModal={openMenu} />
        </button>
      </nav>
      <div className={styles.panel} id="panel" hidden={!openMenu}>
        <ul className={styles.panelWrapper}>
          {navData.map(({ href, title }) => (
            <li key={href} className={styles.panelList}>
              <Link href={href} onClick={() => setOpenMenu(false)}>
                {title}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </header>
  );
};

export default NavigationBar;
