import { Modal } from 'antd';
import { useCallback, useEffect, useRef, useState } from 'react';
import MessageInput from './MessageInput/MessageInput';
import MessageList from './MessageList/MessageList';
import MessageHeader from './ModalHeader/ModalHeader';
import styles from './NotificationModal.module.css';
import { observer } from 'mobx-react';
import { useAppState } from '../../state/appState';
import { Notification } from '../../utils/types';
import compareDates from '../../utils/areEqual';
import { calendarUIStore } from '../../state/CalendarUIStore';

interface NotificationModalProps {
  open: boolean;
  date: Date | null;
  inline?: boolean;
}

const NotificationModal = observer(
  ({ open, date, inline = false }: NotificationModalProps) => {

    const appState = useAppState();
    const noteToEdit: Notification | null = appState.notes.filter((note) => {
        if (
          appState.displayPermission &&
          appState.displayPermission.active &&
          note.date >= new Date(appState.displayPermission.date) &&
          appState.userInfo?.role === 'readonly'
        ) {
          return false;
        } else if (date && compareDates(new Date(note.date), new Date(date))) {
          return true;
        }
      })[0] ?? null;

    const [hasChanged, setHasChanged] = useState<boolean>(false);
    const [messageToEdit, setMessageToEdit] = useState<string>('');
    const [messages, setMessages] = useState<string[]>(noteToEdit?.messages ?? []);
    const [isEditable, setIsEditable] = useState<boolean>(false);
    const [selectedMessageIndex, setSelectedMessageIndex] = useState<number>(-1);

    const handleCancel = async () => {
      calendarUIStore.setOpenModal(false);
      if (hasChanged) {
        setHasChanged(false);
        try {
          if (noteToEdit) {
            appState.fetchActiveUpdateNotes(noteToEdit, messages);
          } else if (appState.activeTeamId && date) {
            appState.createNote({
              date: date,
              messages: messages,
              team: appState.activeTeamId,
            });
          }
        } catch (error) {
          console.log(error);
        }
      }
    };


    const saveChainRef = useRef<Promise<void>>(Promise.resolve());

    const enqueueSave = useCallback(
      (saveDate: Date | null, nextMessages: string[]) => {
        if (!saveDate) return;
        saveChainRef.current = saveChainRef.current.then(async () => {
          const existing = appState.notes.find((note) =>
            compareDates(new Date(note.date), new Date(saveDate)),
          );
          try {
            if (existing) {
              await appState.fetchActiveUpdateNotes(existing, nextMessages);
            } else if (appState.activeTeamId) {
              await appState.createNote({
                date: saveDate,
                messages: nextMessages,
                team: appState.activeTeamId,
              });
            }
          } catch (error) {
            console.log(error);
          }
        });
      },
      [appState],
    );

    useEffect(() => {
      if (!inline || !hasChanged) return;
      enqueueSave(date, messages);
      setHasChanged(false);
    }, [inline, hasChanged, messages, date, enqueueSave]);

    const addMessage = (message: string) => {
      setHasChanged(true);
      setMessages((prevMessages) => [message, ...prevMessages]);
    };

    const handleDeleteNotification = async () => {
      setHasChanged(false);
      if (!noteToEdit) return;
      saveChainRef.current = saveChainRef.current.then(async () => {
        try {
          await appState.fetchActiveDeleteNotes(noteToEdit);
        } catch (error) {
          console.log(error);
        }
      });
    };

    useEffect(() => {
      if (noteToEdit) {
        setMessages(noteToEdit?.messages);
      } else {
        setMessages([]);
      }
    }, [noteToEdit]);

    const content = (
      <>
        <MessageHeader
          DeleteNotification={handleDeleteNotification}
          handleClose={handleCancel}
          teamLeadProfile="/media/links.png"
          setMessages={setMessages}
          isTeamLead={appState.userInfo?.role !== 'readonly' ? true : false}
        />
        <div className={styles.messageList}>
          {messages.length === 0 ? (
            <div className={styles.emptyState}>
              <i className="bi bi-chat-left-text" />
              <span>אין הודעות</span>
            </div>
          ) : (
            <MessageList
              setSelectedMessageIndex={setSelectedMessageIndex}
              setIsEditable={setIsEditable}
              messages={messages}
              setMessages={setMessages}
              setMessageToEdit={setMessageToEdit}
              setHasChanged={setHasChanged}
              isTeamLead={appState.userInfo?.role !== 'readonly' ? true : false}
            />
          )}
        </div>
        {appState.userInfo?.role !== 'readonly' && (
          <div className={styles.messageInput}>
            <MessageInput
              selectedMessageIndex={selectedMessageIndex}
              setMessages={setMessages}
              isEditable={isEditable}
              setIsEditable={setIsEditable}
              addMessage={addMessage}
              messageToEdit={messageToEdit}
              setMessageToEdit={setMessageToEdit}
              setHasChanged={setHasChanged}
            />
          </div>
        )}
      </>
    );

    // Inline mode: used in day view, no Modal wrapper
    if (inline) {
      if (!open) return null;
      return <div className={styles.inlineContainer}>{content}</div>;
    }

    // Modal mode: used in week/month views
    return (
      <Modal
        closable={false}
        open={open}
        footer={null}
        onCancel={handleCancel}
        className={`${styles.modal ?? ''} planner-tour-notification-modal`}
        destroyOnClose
      >
        <div data-tour="notification-modal">{content}</div>
      </Modal>
    );
  },
);

export default NotificationModal;
