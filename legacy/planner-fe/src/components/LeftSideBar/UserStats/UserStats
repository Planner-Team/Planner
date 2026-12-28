import { observer } from 'mobx-react';
import styles from './UserStats.module.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
import { useAppState } from '../../../state/appState';
import { useEffect, useState, useMemo } from 'react';
import { message, Modal, Tooltip } from 'antd';
import { getFullTaskCount, getOpenTasks, getNextShift, OpenTaskDetail, getNextShiftDisplay, getNextAbsence, getNextAbsenceDisplay, NextShiftResult, getEventCountdown } from './StatsUtil';
import { getAllTeamSlots, getSlotTaskById, getSlotTaskByRange } from '../../../services/apiService';
import { PopulateSlot, SlotTask } from '../../../utils/types';
import TaskModal from '../../../pages/TeamPlan/TaskModal/TaskModal';
import ApprovalCard from '../../VacationForm/ModalTabs/ApprovalCard';
import { getAbsenceColor } from '../../../utils/helpers';

interface UserStatsProps {
  userId: string;
}

const formatCountdownDisplay = (countdown: string) => {
  if (!countdown) return null;
  if (countdown.includes('ימים')) {
    const parts = countdown.split(', ');
    return (
      <>
        <div className={styles.countdown}>{parts[0]}</div>
        <div className={styles.countdown}>{parts[1]}</div>
      </>
    );
  }
  return <div className={styles.countdown}>{countdown}</div>;
};


const UserStats = observer(({ userId }: UserStatsProps) => {
  const appState = useAppState();
  const [shiftCountdown, setShiftCountdown] = useState<string>('');
  const [absenceCountdown, setAbsenceCountdown] = useState<string>('');
  const [shiftTooltipOpen, setShiftTooltipOpen] = useState<boolean>(false);
  const [absenceTooltipOpen, setAbsenceTooltipOpen] = useState<boolean>(false);
  const [openTasksModal, setOpenTasksModal] = useState<boolean>(false);
  const [upcomingModal, setUpcomingModal] = useState<'shift' | 'absence' | null>(null);
  const [pendingModal, setPendingModal] = useState<boolean>(false);
  const [selectedTask, setSelectedTask] = useState<{
    slot: PopulateSlot;
    slotTask: SlotTask | null;
  } | null>(null);
  const [loadingTask, setLoadingTask] = useState<boolean>(false);
  const [tasksRefreshToken, setTasksRefreshToken] = useState<number>(0);

  // בקשות ממתינות + החופשה הבאה: store-driven and fetched here on mount —
  // the old value only populated when the vacation modal's certificates tab
  // was opened.
  const pendingCount = appState.myVacationRequests.length;
  useEffect(() => {
    appState.fetchMyVacationRequests();
  }, [appState.userInfo?._id]);

  // The "next shift / next vacation" cards need slots beyond the display
  // filter window (which defaults to the current week). Fetch this user's
  // slots for the next 30 days independently, without touching the global
  // teamSlots store. includeUsernames=[me] scopes the payload to my slots.
  const [userSlots, setUserSlots] = useState<PopulateSlot[] | null>(null);

  useEffect(() => {
    if (!appState.activeTeamId) {
      setUserSlots(null);
      return;
    }
    let cancelled = false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const monthAhead = new Date(today);
    monthAhead.setDate(today.getDate() + 30);
    getAllTeamSlots({
      teamIds: [appState.activeTeamId],
      startDate: today,
      endDate: monthAhead,
      includeShiftTypes: [],
      includeUsernames:
        appState.userInfo?.username ? [appState.userInfo.username] : [],
      socketId: appState.socketId || undefined,
      all: true,
    })
      .then((slots) => {
        if (!cancelled) setUserSlots(slots ?? []);
      })
      .catch(() => {
        if (!cancelled) setUserSlots(null);
      });
    return () => {
      cancelled = true;
    };
  }, [appState.activeTeamId, appState.userInfo]);

  const slotsForStats = userSlots ?? appState.teamSlots ?? [];

  // משימות פתוחות must not be scoped to the displayed range (appState.tasks
  // holds only the current filter window). Fetch my own slot tasks over a
  // full window: 90 days back through 30 days ahead. The backend strips the
  // response to my persona records (same username), so this is all my tasks.
  const [allMyTasks, setAllMyTasks] = useState<SlotTask[] | null>(null);

  useEffect(() => {
    if (!appState.activeTeamId) {
      setAllMyTasks(null);
      return;
    }
    let cancelled = false;
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - 90);
    const end = new Date();
    end.setHours(0, 0, 0, 0);
    end.setDate(end.getDate() + 30);
    getSlotTaskByRange(start, end, appState.activeTeamId, appState.socketId)
      .then((tasks) => {
        if (!cancelled) setAllMyTasks(tasks ?? []);
      })
      .catch(() => {
        if (!cancelled) setAllMyTasks(null);
      });
    return () => {
      cancelled = true;
    };
  }, [
    appState.activeTeamId,
    appState.userInfo,
    appState.socketRefetch,
    appState.socketId,
    tasksRefreshToken,
  ]);

  const openSlotTaskModal = async (
    slotId: string,
    slotDate: Date,
    slotTask: SlotTask | null,
  ) => {
    let slot =
      appState.teamSlots?.find(
        (candidate) => candidate._id?.toString() === slotId,
      ) ??
      slotsForStats.find((candidate) => candidate._id?.toString() === slotId);

    // The stats window spans dates outside the currently loaded calendar
    // range, so fetch just that day if the slot is not in the store.
    if (!slot && appState.activeTeamId) {
      setLoadingTask(true);
      try {
        const start = new Date(slotDate);
        start.setHours(0, 0, 0, 0);
        start.setDate(start.getDate() - 1);
        const end = new Date(slotDate);
        end.setHours(23, 59, 59, 999);
        end.setDate(end.getDate() + 1);
        const slots = await getAllTeamSlots({
          teamIds: [appState.activeTeamId],
          startDate: start,
          endDate: end,
          includeShiftTypes: [],
          includeUsernames: [],
          socketId: appState.socketId || undefined,
        });
        slot = (slots ?? []).find(
          (candidate: PopulateSlot) => candidate._id?.toString() === slotId,
        );
      } catch (error) {
        console.error(error);
      } finally {
        setLoadingTask(false);
      }
    }

    if (!slot) {
      message.error('לא נמצאה המשמרת');
      return;
    }

    setSelectedTask({ slot, slotTask });
  };

  const handleOpenTask = async (openTask: OpenTaskDetail) => {
    const { slotTask } = openTask;
    const slotId = slotTask.slotId?.toString();
    if (!slotId) return;
    await openSlotTaskModal(slotId, new Date(slotTask.date), slotTask);
  };

  const handleCloseSelectedTask = () => {
    setSelectedTask(null);
    // Refresh the open tasks list after edits made in the task modal, even if
    // the socket update has not arrived yet.
    setTasksRefreshToken((token) => token + 1);
  };

  const nextShift = useMemo(() => getNextShift(slotsForStats, appState.userInfo?._id || '', 14, appState.userInfo?.username),
    [slotsForStats, appState.userInfo]);
  const nextShiftDisplay = useMemo(() => getNextShiftDisplay(nextShift), [nextShift]);
  const nextAbsence = useMemo(() => getNextAbsence(slotsForStats, appState.userInfo?._id || '', 30, appState.userInfo?.username),
    [slotsForStats, appState.userInfo]);
  const nextAbsenceDisplay = useMemo(() => getNextAbsenceDisplay(nextAbsence), [nextAbsence]);

  const statsTasks = allMyTasks ?? appState.tasks;
  const counts = useMemo(
    () => getFullTaskCount(userId, statsTasks, appState.userInfo?.username),
    [userId, statsTasks, appState.userInfo?.username]
  );
  const openTasks = useMemo(
    () => getOpenTasks(userId, statsTasks, appState.userInfo?.username),
    [userId, statsTasks, appState.userInfo?.username]
  );

  const handleOpenUpcomingShift = async () => {
    if (!nextShift?.slotId) return;
    const slotId = nextShift.slotId;
    let slotTask: SlotTask | null =
      statsTasks.find((task) => task.slotId?.toString() === slotId) ??
      appState.slotTaskCache[slotId] ??
      null;
    if (!slotTask) {
      const tasks = await getSlotTaskById(slotId, appState.socketId);
      slotTask = tasks?.[0] ?? null;
    }
    await openSlotTaskModal(slotId, new Date(nextShift.date), slotTask);
  };

  useEffect(() => {
    if (!shiftTooltipOpen || !nextShift) {
      if (!shiftTooltipOpen) setShiftCountdown('');
      return;
    }
    const update = () => setShiftCountdown(getEventCountdown(nextShift, true));
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [shiftTooltipOpen, nextShift]);

  useEffect(() => {
    const active = absenceTooltipOpen || upcomingModal === 'absence';
    if (!active || !nextAbsence) {
      if (!active) setAbsenceCountdown('');
      return;
    }
    const update = () => setAbsenceCountdown(getEventCountdown(nextAbsence, false));
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [absenceTooltipOpen, upcomingModal, nextAbsence]);

  return (
    <div data-tour="user-stats">
      <div
        className={`${styles.container} ${styles.clickable}`}
        data-tour="user-stat-open-tasks"
        role="button"
        tabIndex={0}
        onClick={() => setOpenTasksModal(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setOpenTasksModal(true);
          }
        }}
      >
        <div className={styles.countSection}>
          <span className={styles.count}>{counts.incomplete}</span>
          <span className={styles.label}>משימות פתוחות</span>
        </div>
        <i className={`bi bi-clipboard-check ${styles.icon}`} />
      </div>

      <Modal
        open={openTasksModal}
        onCancel={() => setOpenTasksModal(false)}
        footer={null}
        title={`משימות פתוחות (${openTasks.length})`}
        width={480}
        centered
      >
        {openTasks.length === 0 ? (
          <div className={styles.openTasksEmpty}>אין משימות פתוחות</div>
        ) : (
          <div className={styles.openTasksList}>
            {openTasks.map((openTask, index) => (
              <div
                key={`${openTask.slotTaskId ?? 'task'}-${index}`}
                className={`${styles.openTaskRow} ${styles.openTaskClickable}`}
                role="button"
                tabIndex={0}
                onClick={() => {
                  if (!loadingTask) void handleOpenTask(openTask);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (!loadingTask) void handleOpenTask(openTask);
                  }
                }}
              >
                <span className={styles.openTaskText}>{openTask.task}</span>
                <span className={styles.openTaskDate}>
                  {new Intl.DateTimeFormat('he-IL', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                  }).format(openTask.date)}
                </span>
              </div>
            ))}
          </div>
        )}
      </Modal>

      <Modal
        open={selectedTask !== null}
        width="25%"
        footer={null}
        onCancel={handleCloseSelectedTask}
        centered
      >
        {selectedTask && (
          <TaskModal
            slotTask={selectedTask.slotTask}
            slot={selectedTask.slot}
            userInfo={appState.userInfo}
            handleCloseModal={handleCloseSelectedTask}
            typeOfShift={selectedTask.slot.shift?.type ?? 'shift'}
            expandAllUsers
          />
        )}
      </Modal>

      <Modal
        open={upcomingModal === 'absence'}
        onCancel={() => setUpcomingModal(null)}
        footer={null}
        title="החופשה הבאה"
        width={400}
        centered
      >
        {nextAbsence ? (
          <div className={styles.upcomingModalContent}>
            <div className={styles.upcomingRow}>
              <span className={styles.upcomingLabel}>חופשה</span>
              <span className={styles.upcomingValue}>{nextAbsence.title}</span>
            </div>
            <div className={styles.upcomingRow}>
              <span className={styles.upcomingLabel}>תאריך</span>
              <span className={styles.upcomingValue}>
                {new Intl.DateTimeFormat('he-IL', {
                  day: '2-digit',
                  month: '2-digit',
                  year: 'numeric',
                }).format(new Date(nextAbsence.date))}
              </span>
            </div>
            <div className={styles.upcomingRow}>
              <span className={styles.upcomingLabel}>נשארו</span>
              <span className={styles.upcomingCountdown}>
                {absenceCountdown || '—'}
              </span>
            </div>
          </div>
        ) : (
          <div className={styles.openTasksEmpty}>אין חופשה מתוכננת</div>
        )}
      </Modal>

      <Tooltip
        open={shiftTooltipOpen}
        onOpenChange={setShiftTooltipOpen}
        title={
          nextShift ? (
            <div style={{ direction: 'rtl' }}>
              <div ><strong>{nextShift.title}</strong></div>
              <div>תאריך: {new Date(nextShift.date).toLocaleDateString('he-IL')}</div>
              <div>שעות: {nextShift.startTime} - {nextShift.endTime}</div>
              <div style={{ marginTop: 8 }}>נשארו:</div>
              {formatCountdownDisplay(shiftCountdown)}
            </div>
          ) : 'אין משמרת'
        }
      >
        <div
          className={`${styles.container} ${styles.clickable}`}
          data-tour="user-stat-next-shift"
          role="button"
          tabIndex={0}
          onClick={() => {
            if (!loadingTask) void handleOpenUpcomingShift();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              if (!loadingTask) void handleOpenUpcomingShift();
            }
          }}
        >
          <div className={styles.countSection}>
            <div className={styles.topRow}>
              <span className={styles.count}>{nextShiftDisplay.main}</span>
              {nextShiftDisplay.sub && (
                <span className={styles.time}>({nextShiftDisplay.sub})</span>
              )}
            </div>
            <span className={styles.label}>משמרת הבאה</span>
          </div>
          <i className={`bi bi-calendar-check ${styles.icon}`} />
        </div>
      </Tooltip>

      <div
        className={`${styles.container} ${styles.clickable}`}
        data-tour="user-stat-pending"
        role="button"
        tabIndex={0}
        onClick={() => {
          setPendingModal(true);
          appState.fetchMyVacationRequests();
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setPendingModal(true);
            appState.fetchMyVacationRequests();
          }
        }}
      >
        <div className={styles.countSection}>
          <span className={styles.count}>{pendingCount}</span>
          <span className={styles.label}>בקשות ממתינות</span>
        </div>
        <i className={`bi bi-stopwatch ${styles.icon}`} />
      </div>

      <Modal
        open={pendingModal}
        onCancel={() => setPendingModal(false)}
        footer={null}
        title={`בקשות ממתינות (${pendingCount})`}
        width={560}
        centered
      >
        {pendingCount === 0 ? (
          <div className={styles.openTasksEmpty}>אין בקשות ממתינות</div>
        ) : (
          <div className={styles.pendingRequestsList}>
            {appState.myVacationRequests.map((request: any, index: number) => (
              <ApprovalCard
                key={request._id?.toString() ?? index}
                item={request}
                canApprove={false}
                onApprove={() => {}}
                cardColor={getAbsenceColor(
                  request.title,
                  appState.activeTeamShiftsAllTypes,
                )}
              />
            ))}
          </div>
        )}
      </Modal>

      <Tooltip
        open={absenceTooltipOpen}
        onOpenChange={setAbsenceTooltipOpen}
        title={
          nextAbsence && (
            <div style={{ direction: 'rtl' }}>
              <div><strong>{nextAbsence.title}</strong></div>
              <div>תאריך: {new Date(nextAbsence.date).toLocaleDateString('he-IL')}</div>
              <div style={{ marginTop: 8 }}>נשארו:</div>
              {formatCountdownDisplay(absenceCountdown)}
            </div>
          ) 
        }
      >
        <div
          className={`${styles.bottomContainer} ${styles.clickable}`}
          data-tour="user-stat-next-vacation"
          role="button"
          tabIndex={0}
          onClick={() => setUpcomingModal('absence')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setUpcomingModal('absence');
            }
          }}
        >
          <div className={styles.countSection}>
            <span className={styles.count}>{nextAbsenceDisplay.main}</span>
            <span className={styles.label}>החופשה הבאה</span>
          </div>
          <i className={`bi bi-hourglass-split ${styles.icon}`} />
        </div>
      </Tooltip>
    </div>
  );
});

export default UserStats;