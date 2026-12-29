import React from 'react';
import styles from './MessageBox.module.css';
import { DeleteOutlined, EditOutlined } from '@ant-design/icons';
import { observer } from 'mobx-react';
import { useAppState } from '../../../state/appState';

interface MessageBoxProps {
  message: string;
  setMessages: React.Dispatch<React.SetStateAction<string[]>>;
  index: number;
  setMessageToEdit: React.Dispatch<React.SetStateAction<string>>;
  setIsEditable: React.Dispatch<React.SetStateAction<boolean>>;
  setSelectedMessageIndex: React.Dispatch<React.SetStateAction<number>>;
  setHasChanged: React.Dispatch<React.SetStateAction<boolean>>;
  isTeamLead: boolean;
}
const MessageBox: React.FC<MessageBoxProps> = observer(({
  message,
  setMessages,
  index,
  setMessageToEdit,
  setIsEditable,
  setSelectedMessageIndex,
  setHasChanged,
  isTeamLead,
}) => {
  const appState = useAppState();

  return (
    <div className={styles.container}>
      <div className={styles.blueDotContainer}>
        <div className={styles.blueDot}></div>
      </div>

      <div className={styles.messageBox}>
        <div className={styles.messageText}>{message}</div>
      </div>
      <div className={styles.editContainer}>
        {(isTeamLead || appState?.userInfo?.role === "admin") && (
          <EditOutlined
            className={styles.edit}
            onClick={() => {
              setIsEditable(true);
              setSelectedMessageIndex((prev) => index);
              setMessageToEdit((prevMessageToEdit) => message);
            }}
          />
        )}
      </div>
      <div className={styles.deleteContainer}>
        {(isTeamLead || appState?.userInfo?.role === "admin") && (
          <DeleteOutlined
            className={styles.delete}
            onClick={() => {
              setMessages((prevMessages) => {
                const newArray = [...prevMessages];
                newArray.splice(index, 1);
                return newArray;
              });
              setIsEditable(false);
              setHasChanged(true);
            }}
          />
        )}
      </div>
    </div>
  );
});
export default MessageBox;
