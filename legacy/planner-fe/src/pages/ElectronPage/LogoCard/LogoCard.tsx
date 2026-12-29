import styles from "./LogoCard.module.css";

const LogoCard = () => {
  return (
    <div className={styles["logoContainer"]}>
      <div className={styles["logo"]} />
    </div>
  );
};

export default LogoCard;
