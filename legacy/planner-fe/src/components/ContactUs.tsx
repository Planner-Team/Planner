import {Modal} from 'antd';
import styles from './Layout/Header/MainHeader.module.css';

type Props = { isOpen: boolean; handleClose: () => void };

const ContactUs = (props: Props) => {
  return (
    <Modal
      title={<div className={styles['modal_title']}>צור קשר</div>}
      open={props.isOpen}
      className={styles['modal']}
      footer={null}
      onCancel={props.handleClose}
    >
      <div className={styles['modal_second_title']}>
        אנחנו כאן בשבילכם גם במייל וגם !
      </div>
      <div className={styles['modal_contact_details']}>
        <div className={styles['modal_first_contact_details']}>
          <div className={styles['modal_first_contact_details_title']}>
            לקבלת מענה לכל שאלה או תקלה
          </div>
          <div>צוות פיתוח</div>
          <div className={styles['modal_first_contact_mailAndVoip']}>
            <div className={styles['mail_container']}>
              <div>במייל:</div>
              <a
                className={styles['mail']}
                href={'mailto:<teamWork@gmail.com>?body=' + '' + '' + ''}
              >
                teamWork@gmail.com
              </a>
            </div>

          </div>
        </div>
        <hr className={styles['separator']}></hr>
        <div className={styles['modal_first_contact_details']}>
          <div className={styles['modal_second_contact_details_title']}>
            להמלצות ושיפורים במערכת
          </div>
          <div>מנהל המוצר</div>
          <div className={styles['modal_first_contact_mailAndVoip']}>
            <div className={styles['mail_container']}>
              <div>במייל:</div>
              <a
                className={styles['mail']}
                href={'mailto:<maneger@gmail.com>?body=' + '' + '' + ''}
              >
                maneger@gmail.com
              </a>
            </div>

          </div>
        </div>
      </div>
    </Modal>
  );
};

export default ContactUs;
