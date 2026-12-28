import React, { FC } from 'react';
import styles from './ModalHeader.module.css';
import { DeleteOutlined } from '@ant-design/icons';
import { useAppState } from '../../../state/appState';
import Photo from '../../../utils/Photo';

interface Props {
  DeleteNotification: () => void;
  teamLeadProfile: string;
  handleClose: () => void;
  setMessages: React.Dispatch<React.SetStateAction<string[]>>;
  isTeamLead: boolean;
}

const ModalHeader: FC<Props> = ({
  DeleteNotification,
  setMessages,
  isTeamLead,
}) => {
  const appState = useAppState();
  // This panel is the team lead's messages — always show the photo of the
  // active team's lead, not the signed-in user (first teamLead in the team
  const teamLead = appState.activeTeamUsers.find(
    (user) => user.role === 'teamLead',
  );
  return (
    <>
      <div className={styles.container}>
        <div className={styles.userInfo}>
          <Photo
            big={true}
            workId={teamLead?.workId}
            username={teamLead?.username ?? ''}
            name={teamLead?.name ?? ''}
          />
          <div className={styles.details}>
            <div className={styles.username}>הודעות קראצ</div>
          </div>
        </div>
        {isTeamLead && (
          <DeleteOutlined
            onClick={() => {
              DeleteNotification();

              setMessages([]);
            }}
            className={styles.deleteIcon}
          />
        )}
      </div>
      <div className={styles.lineBreaker}></div>
    </>
  );
};

export default ModalHeader;
