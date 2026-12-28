import { BsClipboard } from 'react-icons/bs';
import { isSameDay } from 'date-fns';
import { useEffect, useState } from 'react';
import { useAppState } from '../../../../state/appState';
import { observer } from 'mobx-react';
import AllTasksModal from '../AllTasksModal/AllTasksModal';
import styles from './TaskModalTrigger.module.css';
import { calendarUIStore } from '../../../../state/CalendarUIStore';

interface TaskModalTriggerProps {
  date: Date;
  showLabel?: boolean;
}

export const TaskModalTrigger = observer(
  ({ date, showLabel = false }: TaskModalTriggerProps) => {
    const appState = useAppState();
    const { taskLoading: loading, slotsWithTasks, slotTaskCache } = appState;
    const [open, setOpen] = useState<boolean>(false);

    const slotsForDay =
      appState.teamSlots?.filter((s) => {
        const slotDate = new Date(s.date);

        if (!isSameDay(slotDate, date)) return false; // filter 1: same day as the card's date
        const shift = s.shift;
        if (!shift || !shift.isActive) return false; // filter 2: shift must be active
        if (s.shift.type !== 'shift') return false; // filter 3: must be a "shift" type
        if (s.shift.nonRecurring && (s.users?.length ?? 0) === 0) return false;

        return true;
      }) ?? [];

    const hasSlots = slotsForDay.length > 0;

    const readonly = appState.userInfo?.role === 'readonly';

    // For readonly: only enabled when the day actually has tasks
    const hasTasksForDay = slotsForDay.some((s) => {
      const task = s._id ? slotTaskCache[s._id.toString()] : null;
      return task != null;
    });

    const disabled = readonly ? !hasTasksForDay : !hasSlots;

    const handleOpen = async () => {
      if (!appState.activeTeamId) return;
      appState.selectedDate = date;
      await appState.fetchActiveTeamSlots();
      await appState.loadDay(appState.activeTeamId); // populate slotTaskCache for the day
      setOpen(true);
    };

    // Tour-driven: open AllTasksModal when our day is requested, close otherwise.
    useEffect(() => {
      if (calendarUIStore.tourAllTasksToken === 0) return;
      const requested = calendarUIStore.tourAllTasksDate;
      if (requested && isSameDay(new Date(requested), date)) {
        handleOpen();
      } else {
        setOpen(false);
      }
    }, [calendarUIStore.tourAllTasksToken]);

    const isTourTarget =
      calendarUIStore.tourAllTasksDate != null &&
      isSameDay(new Date(calendarUIStore.tourAllTasksDate), date);

    return (
      <>
        <button
          className={styles.btn}
          data-tour={isTourTarget ? 'all-tasks-trigger' : undefined}
          onClick={(e) => {
            e.stopPropagation();
            handleOpen();
          }}
          disabled={disabled}
        title={hasSlots ? 'הצג את כל המשימות' : 'אין משימות'}
        >
          <BsClipboard />
        {showLabel && ' כל המשימות'}
        </button>

        <AllTasksModal
          date={date}
          open={open}
          onClose={() => setOpen(false)}
          loading={loading}
          slotsWithTasks={slotsWithTasks}
        />
      </>
    );
  },
);