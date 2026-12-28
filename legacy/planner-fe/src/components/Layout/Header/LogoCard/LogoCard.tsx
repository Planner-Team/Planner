import styles from './logoCard.module.css';
import { useNavigate } from 'react-router-dom';

const LogoCard = () => {
  const navigate = useNavigate();
  return <div className={styles['logo']} onClick={() => navigate(`/`)} />;
};

export default LogoCard;
