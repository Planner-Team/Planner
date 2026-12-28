import { useMemo } from 'react';
import { Modal } from 'antd';
import { format } from 'date-fns';
import { he } from 'date-fns/locale/he';
import { getTextColor } from '../../../../utils/getTextColor';
import styles from './UserTasksModal.module.css';

interface TaskItem {
  task: string;
  completed: boolean;
  slotId: string;
  slotTitle: string;
  slotColor: string;
  date: string;
  startTime: string;
  endTime: string;
}

interface UserTasksModalProps {
  open: boolean;
  userStats: {
    user: any;
    total: number;
    completed: number;
    tasks: TaskItem[];
  } | null;
  onClose: () => void;
}

const UserTasksModal = ({ open, userStats, onClose }: UserTasksModalProps) => {
  const s = styles as any;

  const groupedSlots = useMemo(() => {
    if (!userStats?.tasks) return [];

    const map = new Map<string, any>();

    userStats.tasks.forEach((t: TaskItem) => {
      const key = t.slotId || `${t.slotTitle}-${t.date}`;
      if (!map.has(key)) {
        map.set(key, {
          slotTitle: t.slotTitle,
          slotColor: t.slotColor || '#ccc',
          date: t.date,
          startTime: t.startTime,
          endTime: t.endTime,
          tasks: [],
        });
      }
      map.get(key).tasks.push(t);
    });

    return Array.from(map.values());
  }, [userStats]);

  const formatDayTime = (date: string, startTime: string, endTime: string) => {
    try {
      const d = new Date(date);
      const dayName = format(d, 'EEEE', { locale: he });
      return `${dayName} ${format(d, 'dd/MM')} • ${startTime} - ${endTime}`;
    } catch {
      return date || '';
    }
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      width={650}
      closable={false}
      className={s.modalOverlay}
      styles={{
        body: {
          maxHeight: '75vh',
          overflowY: 'auto',
        },
      }}
    >
      {userStats && (
        <div>
          <div className={s.header}>
            <h3 className={s.userName}>
              {userStats.user?.name ?? 'לא ידוע'}
            </h3>
            <span className={s.statusTitle}>סטטוס משימות</span>
          </div>

          <div className={s.cardsList}>
            {groupedSlots.map((group: any, groupIdx: number) => {
              const shiftColor = group.slotColor || '#ccc';

              return (
                <div key={groupIdx} className={s.shiftCard}>
                  <div
                    className={s.shiftHeader}
                    style={{ backgroundColor: shiftColor }}
                  >
                    <span
                      className={s.shiftTitle}
                      style={{ color: getTextColor(shiftColor) }}
                    >
                      {group.slotTitle}
                    </span>
                    <span
                      className={s.shiftTime}
                      style={{ color: getTextColor(shiftColor) }}
                    >
                      {formatDayTime(group.date, group.startTime, group.endTime)}
                    </span>
                  </div>

                  <div className={s.tasksList}>
                    {group.tasks.map((t: TaskItem, idx: number) => (
                      <div key={idx} className={s.taskRow}>
                        <span className={s.taskName}>
                          {t.task || '(ללא תיאור)'}
                        </span>
                        <span
                          className={`${s.statusBadge} ${
                            t.completed ? s.completed : s.pending
                          }`}
                        >
                          {t.completed ? 'הושלם' : 'לא הושלם'}
                        </span>
                      </div>
                    ))}

                    {group.tasks.length === 0 && (
                      <div className={s.emptyState}>אין משימות במשמרת זו</div>
                    )}
                  </div>
                </div>
              );
            })}

            {groupedSlots.length === 0 && (
              <div className={s.emptyState}>אין משימות למשתמש זה</div>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
};

export default UserTasksModal;