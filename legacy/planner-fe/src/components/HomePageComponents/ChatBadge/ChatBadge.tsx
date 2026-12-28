import { Badge } from 'antd';
import { observer } from 'mobx-react';
import { calendarUIStore } from '../../../state/CalendarUIStore';
import styles from './ChatBadge.module.css';
import { useAppState } from '../../../state/appState';
import compareDates from '../../../utils/areEqual';

interface ChatBadgeProps {
  date: Date;
}

const ChatBadge = observer(({ date }: ChatBadgeProps) => {
  const { notes, userInfo, displayPermission } = useAppState();

  const noteCount =
    notes.find(
      (note) =>
        compareDates(new Date(note.date), date) &&
        !(
          userInfo?.role === 'readonly' &&
          displayPermission?.active &&
          new Date(note.date) >= new Date(displayPermission.date)
        ),
    )?.messages?.length ?? 0;

  const handleClick = () => {
    calendarUIStore.setSelectedDateNote(date);
    calendarUIStore.setOpenModal(true);
  };

  const isTourTarget =
    calendarUIStore.tourHighlightNoteDate != null &&
    compareDates(new Date(calendarUIStore.tourHighlightNoteDate), date);

  return (
    <Badge
      count={noteCount}
      size="small"
      offset={[0, -7]}
      style={{ top: 5, right: 0 }}
    >
      <i
        className={`bi bi-chat-left ${styles.icon}`}
        data-tour={isTourTarget ? 'notification-trigger' : undefined}
        onClick={(e) => {
          e.stopPropagation();
          handleClick();
        }}
      />
    </Badge>
  );
});

export default ChatBadge;