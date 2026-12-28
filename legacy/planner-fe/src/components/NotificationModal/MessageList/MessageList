import React, { FC, useEffect, useRef } from 'react';
import MessageBox from '../MessageBox/MessageBox';
import styles from './MessageList.module.css';

interface Props {
  messages: string[];
  setMessages: React.Dispatch<React.SetStateAction<string[]>>;
  setMessageToEdit: React.Dispatch<React.SetStateAction<string>>;
  setIsEditable: React.Dispatch<React.SetStateAction<boolean>>;
  setSelectedMessageIndex: React.Dispatch<React.SetStateAction<number>>;
  setHasChanged: React.Dispatch<React.SetStateAction<boolean>>;
  isTeamLead: boolean
}

const MessageList: FC<Props> = ({
  messages,
  setMessages,
  setMessageToEdit,
  setIsEditable,
  setSelectedMessageIndex,
  setHasChanged,
  isTeamLead
}) => {
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTo({
        top: listRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [messages]);
  return (
    <div className={styles.listContainer} ref={listRef}>
      {messages
        .slice(0)
        .reverse()
        .map((message, index) => (
          <MessageBox
            key={index}
            setIsEditable={setIsEditable}
            setSelectedMessageIndex={setSelectedMessageIndex}
            setMessageToEdit={setMessageToEdit}
            message={message}
            setMessages={setMessages}
            index={messages.length - 1 - index}
            setHasChanged={setHasChanged}
            isTeamLead={isTeamLead}
          />
        ))}
    </div>
  );
};

export default MessageList;
