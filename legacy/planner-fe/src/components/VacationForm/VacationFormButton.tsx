import { Button, ConfigProvider, Form, message } from 'antd';
import { useState } from 'react';
import styles from './vacationFormButton.module.css';
import VacationModal from './VacationModal/VacationModal';
import 'bootstrap-icons/font/bootstrap-icons.css';

const VacationFormButton: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const showModal = () => {
    setIsModalOpen(true);
  };

  const handleCancel = () => {
    setIsModalOpen(false);
  };

  return (
    <div className={styles['vacation-form']} data-tour="vacation-button">
      <Button
        onClick={showModal}
        className={`${styles['modal-button']} ${styles['custom-button']} no-dark-btn`}
      >
        ניהול חופשות
        <i className={`bi bi-box-arrow-up-right ${styles.icon}`} />
      </Button>
      {isModalOpen && <VacationModal onClose={handleCancel} />}
    </div>
  );
};

export default VacationFormButton;
