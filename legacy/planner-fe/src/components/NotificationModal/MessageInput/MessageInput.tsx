import React, { useState } from 'react';
import styles from './MessageInput.module.css';
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  SendOutlined,
} from '@ant-design/icons';
import { Input } from 'antd';
import { observer } from 'mobx-react';
import { useAppState } from '../../../state/appState';
const { TextArea } = Input;
interface Props {
  addMessage: (message: string) => void;
  messageToEdit: string;
  setMessageToEdit: React.Dispatch<React.SetStateAction<string>>;
  isEditable: boolean;
  setIsEditable: React.Dispatch<React.SetStateAction<boolean>>;
  setMessages: React.Dispatch<React.SetStateAction<string[]>>;
  selectedMessageIndex: number;
  setHasChanged: React.Dispatch<React.SetStateAction<boolean>>;
}

const MessageInput: React.FC<Props> = observer(
  ({
    addMessage,
    messageToEdit,
    setMessageToEdit,
    isEditable,
    setIsEditable,
    setMessages,
    selectedMessageIndex,
    setHasChanged,
  }) => {
    const [direction, setDirection] = useState('rtl');

    const sendMessage = () => {
      if (messageToEdit) {
        addMessage(messageToEdit);
        setMessageToEdit(() => '');
      }
    };
    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        if (!isEditable) sendMessage();
        else {
          handleConfirmEdit();
        }
        e.preventDefault();
      } else if (e.key === 'Enter' && e.shiftKey) {
        e.preventDefault();
        const textarea = e.target as HTMLTextAreaElement;
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const value = textarea.value;

        const newValue =
          value.substring(0, start) + '\n' + value.substring(end);

        setMessageToEdit(newValue);
        setTimeout(() => {
          textarea.selectionStart = textarea.selectionEnd = start + 1;
        }, 0);
      }
    };
    const handleConfirmEdit = () => {
      if (messageToEdit !== '')
        setMessages((prevMessages) => {
          const newMessages = [...prevMessages];
          newMessages[selectedMessageIndex] = messageToEdit;
          return newMessages;
        });
      setMessageToEdit(() => '');
      setIsEditable(false);
      setHasChanged(true);
    };

    const handleChange = (e) => {
      const value = e.target.value;
      setMessageToEdit((prev) => value);

      const firstChar = value.trim()[0];
      if (firstChar) {
        if (/[\u0590-\u05FF]/.test(firstChar)) {
          setDirection('rtl');
        } else {
          setDirection('ltr');
        }
      }
    };

    return (
      <div
        className={`${styles.container} ${isEditable ? styles.withEdit : styles.withoutEdit}`}
      >
        <div className={styles.inputContainer}>
          <TextArea
            className={styles.textArea}
            value={messageToEdit}
            onChange={handleChange}
            placeholder="כתוב את ההודעות כאן"
            autoSize={{ minRows: 1, maxRows: 6 }}
            onKeyDown={handleKeyDown}
            dir={direction}
          />
        </div>
        {!isEditable ? (
          <div>
            <SendOutlined
              className={`${styles.sendOutButton}  ${messageToEdit ? 'hidden' : ''}`}
              onClick={sendMessage}
            />
          </div>
        ) : (
          <div
            className={`${styles['editContainer']}  ${messageToEdit ? 'hidden' : ''}`}
          >
            <CheckCircleOutlined
              className={`${styles.checkCircle} ${messageToEdit === '' ? styles.disabled : ''}`}
              onClick={handleConfirmEdit}
            />

            <CloseCircleOutlined
              className={styles.closeCircle}
              onClick={() => {
                setIsEditable(false);
                setMessageToEdit(() => '');
              }}
            />
          </div>
        )}
      </div>
    );
  },
);

export default MessageInput;
