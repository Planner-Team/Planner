import { observer } from 'mobx-react';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useAppState } from '../../state/appState';
import getUserDataForTeam from '../../utils/archiveState';
import styles from './newDisplayUsers.module.css';
import { Empty } from 'antd';
import { PopulateSlot, PopulateUser, User } from '../../utils/types';
import dayjs from 'dayjs';
import { calendarUIStore } from '../../state/CalendarUIStore';
import { isActiveInDateRange } from '../../utils/isActiveInDateRange';
import Photo from '../../utils/Photo';
import { CellContainer } from './CellContainer/CellContainer';
import { LazyTooltip } from '../common/LazyTooltip';
import { groupBy, userDayKey } from '../../utils/lookup';
import CustomDateHeader from '../HomePageComponents/CustomDateHeader/CustomDateHeader';

type Props = {
  handleSelectEvent?: (slot: PopulateSlot) => void;
  fromShibutz?: boolean;
  taskAssign?: boolean;

  scrollPercent?: number;
  onScrollPosition?: (percent: number) => void;
};

export const optimizeString: (
  str: string,
  maxChars: number,
) => string | React.ReactElement = (str: string, maxChars: number) => {
  if (str.length > maxChars) {
    return (
      <LazyTooltip color="gray" title={str}>
        <>{str.substring(0, maxChars) + '...'}</>
      </LazyTooltip>
    );
  }
  return str;
};

const NO_SLOTS: never[] = [];

const NewDisplayUsers: React.FC<Props> = observer((props: Props) => {
  const appState = useAppState();

  const relevantUsers = useMemo(() => {
    return appState.activeTeamUsers
      ?.filter(
        (user) =>
          user.active &&
          !getUserDataForTeam(user, appState.activeTeamId ?? '').archive &&
          (user.role === 'readonly' || user.role === 'teamLead') &&
          (!user.isonCall || isActiveInDateRange(user, appState.dateRange)) &&
          // per-user filter ("רק המשמרות שלי"): keep only the selected
          // persona(s); personas share one username, so match by username
          (appState.filteredUsers.length === 0 ||
            appState.filteredUsers.some(
              (filtered) => filtered.username === user.username,
            )),
      )
      ?.sort((a, b) => {
        if (a.isonCall === b.isonCall) return 0;
        return a.isonCall ? 1 : -1;
      });
  }, [
    appState.activeTeamUsers,
    appState.activeTeamId,
    appState.dateRange,
    appState.filteredUsers,
  ]);

  const [focusedCell, setFocusedCell] = useState<{
    userId: string;
    dateIndex: number;
  } | null>({ userId: relevantUsers[0]?._id, dateIndex: 0 });

  const team = useMemo(() => {
    return appState.myTeams.filter(
      (t) => t?._id?.toString() === appState.activeTeamId,
    )[0]?.name;
  }, [appState.myTeams, appState.activeTeamId]);
  const autoCompleteRefs = useRef<
    Record<string, { input: HTMLInputElement | null } | null>
  >({});

  const scaleByUser = useMemo(() => {
    const totals = new Map<string, number>();
    const today = dayjs(appState.selectedDate);
    const start = today.startOf('week');
    const end = today.endOf('week');

    appState.teamSlots?.forEach((slot) => {
      const value = slot.shift?.scaleValue;
      if (slot.shift?.type !== 'shift' || !value || typeof value !== 'number')
        return;

      const d = dayjs(slot.date);
      if (d.isBefore(start) || d.isAfter(end)) return;

      const userIds = new Set(slot.users?.map((u) => u?._id) ?? []);
      userIds.forEach((id) => {
        if (id) totals.set(id, (totals.get(id) ?? 0) + value);
      });
    });

    return totals;
  }, [appState.teamSlots, appState.selectedDate]);

  const calculateScale = useCallback(
    (userRun?: User) => scaleByUser.get(userRun?._id ?? '') ?? 0,
    [scaleByUser],
  );


  // scrolling the table to the matching position
  useEffect(() => {
    if (!props.fromShibutz || props.scrollPercent === undefined) return;
    const table = document.getElementById('table');
    if (!table) return;
    const maxScroll = table.scrollWidth - table.clientWidth;
    const target = -(props.scrollPercent / 100) * maxScroll;
    // Skip if we're already there (the echo of our own reported scroll got
    // reflected back down) — keeps the round-trip loop from re-scrolling
    if (Math.abs(table.scrollLeft - target) > 1) {
      // 'instant' override: a CSS smooth-scroll on the table would make
      // dragging the slider lag behind and only settle on release
      table.scrollTo({
        left: target,
        // 'instant' isn't in this TS lib's ScrollBehavior union yet; cast
        // because we still want the guaranteed non-animated override
        behavior: 'instant' as ScrollBehavior,
      });
    }
  }, [props.scrollPercent, props.fromShibutz]);

  // Two-way sync: report the table's horizontal position back on every scroll
  // event so the AssignPage slider thumb follows live
  useEffect(() => {
    if (!props.fromShibutz) return;
    const table = document.getElementById('table');
    if (!table) return;
    const handleScroll = () => {
      const maxScroll = table.scrollWidth - table.clientWidth;
      if (maxScroll <= 0) return;
      props.onScrollPosition?.((-table.scrollLeft / maxScroll) * 100);
    };
    table.addEventListener('scroll', handleScroll, { passive: true });
    return () => table.removeEventListener('scroll', handleScroll);
  }, [props.fromShibutz, props.onScrollPosition]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!props.fromShibutz) return;
      const firstUser = relevantUsers[0];

      const autoCompleteKey = `${firstUser?._id}-${appState.dateRange[0].getTime()}`;
      const ref = autoCompleteRefs.current[autoCompleteKey]?.input;
      if (ref) {
        ref.focus();
        ref.blur();
      }
      setFocusedCell({ userId: firstUser?._id, dateIndex: 0 });
      const element = document.getElementById(firstUser?._id);
      if (
        element?.parentNode?.children &&
        element?.parentNode?.children?.length > 0
      ) {
        element?.parentNode?.children[1].classList.add(styles['focused']);
      }
    }, 1000);
    return () => {
      clearTimeout(timer);
    };
  }, [appState.activeTeamUsers]);

  useEffect(() => {
    if (!props.fromShibutz || !focusedCell || calendarUIStore.openModal) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const isNotOnInput = !JSON.stringify(String(e?.target)).includes('Input');

      if (!focusedCell) return;

      const { userId, dateIndex } = focusedCell;
      const userIndex = relevantUsers.findIndex((u) => u?._id === userId);

      const dateRangeLength = appState.dateRange?.length || 0;

      if (e.key === 'ArrowRight' && isNotOnInput) {
        e.preventDefault();
        const prevDateIndex =
          dateIndex > 0
            ? (dateIndex - 1 + dateRangeLength) % dateRangeLength
            : 0;
        setFocusedCell({ userId, dateIndex: prevDateIndex });
      } else if (e.key === 'ArrowLeft' && isNotOnInput) {
        e.preventDefault();
        const nextDateIndex =
          dateIndex === dateRangeLength - 1
            ? dateRangeLength - 1
            : (dateIndex + 1) % dateRangeLength;
        setFocusedCell({ userId, dateIndex: nextDateIndex });
      } else if (e.key === 'ArrowDown' && isNotOnInput) {
        e.preventDefault();
        const nextUserIndex =
          userIndex === relevantUsers.length - 1
            ? relevantUsers.length - 1
            : (userIndex + 1) % relevantUsers.length;
        const nextUser = relevantUsers[nextUserIndex];
        setFocusedCell({ userId: nextUser?._id, dateIndex: dateIndex });
        const tableElement = document.getElementById('table');
        const cellElement = document.getElementById(nextUser?._id);
        if (cellElement && cellElement.style) {
          tableElement?.scrollTo({
            behavior: 'smooth',
            top: cellElement?.clientHeight * (userIndex + 1),
          });
        }
      } else if (e.key === 'ArrowUp' && isNotOnInput) {
        e.preventDefault();
        const prevUserIndex =
          userIndex > 0 ? (userIndex - 1) % relevantUsers.length : 0;
        const prevUser = relevantUsers[prevUserIndex];

        setFocusedCell({ userId: prevUser?._id, dateIndex: dateIndex });
        const tableElement = document.getElementById('table');
        const cellElement = document.getElementById(prevUser?._id);
        if (cellElement) {
          tableElement?.scrollTo({
            behavior: 'smooth',
            top: cellElement?.clientHeight * (userIndex - 1),
          });
        }
      } else if (e.key === 'Enter' && isNotOnInput) {
        e.preventDefault();
        const autoCompleteKey = `${userId}-${appState.dateRange[dateIndex].getTime()}`;
        const ref = autoCompleteRefs.current[autoCompleteKey]?.input;
        if (ref) {
          ref.focus();
          const enterEvent = new KeyboardEvent('keydown', {
            key: 'Enter',
            code: 'Enter',
            keyCode: 13,
            which: 13,
            bubbles: true,
            cancelable: true,
          });
          ref.dispatchEvent(enterEvent);
        }
      } else if (e.key === 'Escape') {
        const activeElement = document.activeElement;
        if (activeElement && activeElement.tagName === 'INPUT') {
          (activeElement as HTMLElement).blur();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    const colors = () => {
      const prevFocused = document.querySelectorAll('[class*="focused"]');
      if (prevFocused) {
        prevFocused.forEach((e) => e.classList.remove(styles['focused']));
      }
      const rrr = document.getElementById(focusedCell.userId);
      if (rrr?.parentNode?.children && rrr?.parentNode?.children?.length > 0) {
        rrr?.parentNode?.children[focusedCell.dateIndex + 1].classList.add(
          styles['focused'],
        );
      }
    };
    setTimeout(() => {
      colors();
    }, 1);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [
    focusedCell,
    props.fromShibutz,
    appState.activeTeamUsers,
    appState.dateRange,
  ]);

  const slotsByUserDay = useMemo(() => {
    if (!appState.teamSlots || !appState.activeTeamId)
      return new Map<string, (typeof appState.teamSlots)[number][]>();
    const choresOnly = props.taskAssign === true;
    return groupBy(appState.teamSlots, (slot) => {
      if (!slot.date) return null;
      if (choresOnly && slot.shift?.type !== 'chore') return null;
      const keys: string[] = [];
      for (const u of slot.users ?? [])
        if (u?._id) keys.push(userDayKey(u._id, slot.date));
      return keys;
    });
  }, [appState.teamSlots, appState.activeTeamId, props.taskAssign]);

  const showWeeklyBalance =
    !props.fromShibutz &&
    (appState.userInfo?.role !== 'readonly' ||
      (appState.currentTeam?.isVisibleValue &&
        appState.userInfo?.role === 'readonly'));

  if (relevantUsers.length === 0) {
    return (
      <div style={{ height: '60vh', display: 'flex' }}>
        <Empty
          description={'אין עובדים בקבוצה'}
          imageStyle={{ height: 150 }}
          style={{ margin: 'auto', fontSize: 'x-large', fontWeight: 'bold' }}
        />
      </div>
    );
  }

  // Row width must cover the pinned user column plus every day column so
  // cells never squeeze. The exact numbers live in newDisplayUsers.module.css
  // as --user-col / --day-col, so CSS and this calculation can't drift apart.
  const fixedRowWidth = `calc(var(--user-col) + ${appState.dateRange.length} * var(--day-col))`;
  const rowWidth =
    props.fromShibutz || appState.dateRange.length > 7
      ? fixedRowWidth
      : '100%';

  return (
    <div className={props.fromShibutz ? styles['shibutz-frame'] : styles['table-wrapper']} data-tour="users-table">
      <div
        className={styles['table-container']}
        style={{
          height: '100%',
          width: '100%',
          boxSizing: 'border-box',
          overflowY: 'auto',
          overflowX: props.fromShibutz ? 'auto' : undefined,
        }}
        id="table"
      >
      <div
        className={`${styles['row-container']} ${styles['sticky-header']}`}
        style={{
          width: rowWidth,
        }}
      >
        <div
          className={
            props.fromShibutz
              ? styles['cell-team-shibutz']
              : styles['cell-team']
          }
        >
          {team}
        </div>
        {appState.dateRange?.map((date) => {
          return (
            <div
              key={date.getTime()}
              className={
                props.fromShibutz ? styles['daysOfShibutz'] : styles['days']
              }
            >
              <CustomDateHeader date={date} border />
            </div>
          );
        })}
      </div>
      {relevantUsers?.map((user) => (
        <div
          key={user._id}
          className={styles['row-container']}
          style={{ width: rowWidth }}
        >
          {
            <div
              style={{
                backgroundColor: user.isonCall ? 'rgb(185, 185, 185)' : '',
                ...(showWeeklyBalance
                  ? {
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'center',
                      alignItems: 'center',
                      gap: '0.4vh',
                      textAlign: 'center',
                    }
                  : props.fromShibutz
                    ? {}
                    : {
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'center',
                        alignItems: 'center',
                        textAlign: 'center',
                      }),
              }}
              className={styles['user-cell']}
            >
              <div
                style={{
                  height: props.fromShibutz
                    ? '10vh'
                    : showWeeklyBalance
                      ? 'auto'
                      : '5vh',
                  ...(showWeeklyBalance || props.fromShibutz
                    ? {}
                    : {
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        textAlign: 'center',
                      }),
                }}
              >
                <p
                  style={{
                    marginBlockStart: props.fromShibutz ? '5px' : 0,
                    ...(props.fromShibutz ? {} : { margin: 0 }),
                  }}
                >
                  {user.name}
                </p>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'center',
                    marginTop: props.fromShibutz ? '1vh' : '0.4vh',
                  }}
                >
                  <Photo
                    key={user?._id}
                    username={user.username}
                    big={false}
                    size={props.fromShibutz ? undefined : 32}
                    name={user.name}
                    workId={user.workId}
                  />
                </div>
              </div>
              {showWeeklyBalance && (
                <div className={styles['calculateDiv']}>
                  <p>מאזן שבועי:{calculateScale(user)}</p>
                </div>
              )}
            </div>
          }
          {appState.dateRange?.map((date, dateIndex) => {
            const autoCompleteKey = `${user?._id}-${date.getTime()}`;
            const relevantSlots =
              slotsByUserDay.get(userDayKey(user?._id, date)) ?? NO_SLOTS;
            return (
              <CellContainer
                key={autoCompleteKey}
                fromShibutz={props.fromShibutz}
                user={user}
                date={date}
                dateIndex={dateIndex}
                relevantSlots={relevantSlots}
                handleSelectEvent={props.handleSelectEvent}
                autoCompleteKey={autoCompleteKey}
                autoCompleteRefs={autoCompleteRefs}
                focusedCell={focusedCell}
                setFocusedCell={setFocusedCell}
                teamId={appState.activeTeamId}
                taskAssign={props.taskAssign}
              />
            );
          })}
        </div>
      ))}
      </div>
    </div>
  );
});

export default NewDisplayUsers;
