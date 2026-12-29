import React, {
  useEffect,
  useRef,
  useState,
  useMemo,
  useCallback,
} from 'react';
import useTableSelect from '../../hooks/hotkeys/useTableSelect';
import { useAppState, populatedSlotToDtoSlot } from '../../state/appState';
import styles from './timeLineTable.module.css';
import getUserDataForTeam from '../../utils/archiveState';
import { observer } from 'mobx-react';
import { ConfigProvider, FloatButton, Slider } from 'antd';
import handleGenerateExcelOfUsersTeam from '../../utils/excelUsersTeam';
import { addDays } from 'date-fns';
import {
  deleteShift,
  getAllTeamSlots,
  getAllTeamsShifts,
  updateSlot,
} from '../../services/apiService';
import { DownloadOutlined, LoadingOutlined } from '@ant-design/icons';
import {
  PopulatedSlot,
  PopulateSlot,
  Shift,
  Slot,
  Team,
  User,
} from '../../utils/types';
import { format } from 'date-fns';
import { RowInTable } from './AddShiftToWorker/RowInTable/RowInTable';
import { useTableHotkeys } from '../../hooks/hotkeys/useTableHotkeys';
import {
  AnyShift,
  ShiftCell,
  ShiftCellTarget,
  SlotShift,
} from '../../hooks/hotkeys/types';
import {
  canAssignShift,
  getAvailableShifts,
  isSameCalendarDay,
  toDateKey,
} from '../../utils/timelineTable.utils';
import { useShiftClipboard } from '../../hooks/hotkeys/useShiftClipboard';
import { useShiftDelete } from '../../hooks/hotkeys/useShiftDelete';
import { useShiftHistory } from '../../hooks/hotkeys/useShiftHistory';
import { faExternalLinkAlt } from '@fortawesome/free-solid-svg-icons';

const TABLE_THEME = {
  components: {
    Popover: {
      borderRadius: 8,
      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
    },
  },
};
const NO_SLOTS: PopulateSlot[] = [];

const TimeLineTable = observer(() => {
  const appState = useAppState();
  const [twoWeekData, setTwoWeekData] = useState<any[]>([]);
  // const [teamInCash, setTeamInCash] = useState<Set<string>>(new Set());
  // const [slotsInCash, setSlotsInCash] = useState<Set<string>>(new Set());

  const [newUserList, setNewUserList] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [popoverContent, setPopoverContent] = useState<any[]>([]);

  const days = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];

  const team = appState.myTeams.filter(
    (t) => t._id?.toString() === appState.activeTeamId,
  )[0]?.name;

  // The excel follows the sidebar's regular team selector (activeTeamId).
  const activeTeam = useMemo(
    () =>
      appState.myTeams.find(
        (t) => t._id?.toString() === appState.activeTeamId,
      ),
    [appState.myTeams, appState.activeTeamId],
  );

  const checkIfTeamLeadExists: string[] = [];

  const permissions: boolean =
    appState.userInfo?.role === 'admin' ||
    appState.userInfo?.role === 'readonlyLead' ||
    appState.userInfo?.role === 'departmentLead' ||
    appState.userInfo?.role === 'departmentHead' ||
    appState.userInfo?.role === 'teamLead';

  const twoWeekIfNeed = useMemo(() => {
    if (permissions) {
      // Has permissions: use filterStartDate to filterEndDate (29 days)
      const dates: Date[] = [];
      for (let index = 0; index < 29; index++) {
        dates.push(addDays(appState.filterStartDate, index));
      }
      return dates;
    } else {
      // Team member (no permissions): only 7 days
      const dates: Date[] = [];
      for (let index = 0; index < 7; index++) {
        dates.push(addDays(appState.selectedDate, index));
      }
      return dates;
    }
  }, [permissions, appState.filterStartDate, appState.selectedDate]);

  const slotsPerUser = useMemo(() => {
    const map = new Map<string, PopulateSlot[]>();
    newUserList.forEach((user) => map.set(user._id, []));
    twoWeekData.forEach((slot) => {
      slot.users.forEach((userInSlot) => {
        map.get(userInSlot._id)?.push(slot);
      });
    });
    return map;
  }, [twoWeekData, newUserList]);

  const visibleUsers = useMemo(
    () =>
      newUserList?.filter(
        (u) => !(u?.isonCall && (slotsPerUser.get(u._id)?.length ?? 0) === 0),
      ) ?? [],
    [newUserList, slotsPerUser],
  );
  const hotkeyNavigationController = useTableSelect({
    rowCount: visibleUsers.length,
    colCount: twoWeekIfNeed.length,
  });

  // true for the header of the column containing the selected cell
  const isColSelected = useCallback(
    (colIndex: number) =>
      hotkeyNavigationController.selection.isActive &&
      hotkeyNavigationController.currentCol === colIndex,
    [hotkeyNavigationController],
  );

  // clear selection (and the row/column highlight) when clicking outside of the table
  useEffect(() => {
    if (!hotkeyNavigationController.selection.isActive) return;
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('[data-shift-table]')) return;
      // antd portals (popover content, tooltips) are mounted to <body>
      if (target.closest('.ant-popover, .ant-tooltip')) return;
      hotkeyNavigationController.clear();
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, [
    hotkeyNavigationController.selection.isActive,
    hotkeyNavigationController.clear,
  ]);

  // const hotkeyShiftClipboardController = useShiftClipboard()

  const addUserToShift = useCallback(
    async (shift: Shift | SlotShift, user: User, date: Date) => {
      const globalTasks = shift.dailyTasks
        ? shift.dailyTasks
            .filter(
              (dailyTask) =>
                dailyTask.day ===
                format(new Date().toISOString(), 'EEEE').toLowerCase(),
            )
            .map((dailyTask) =>
              dailyTask.tasks.map((task) => ({
                task,
                completed: false,
              })),
            )
            .flat()
        : [];

      const slot: Slot = {
        users: [user._id],
        date: date.toISOString(),
        shift: shift._id,
        teamLeadNote: '',
        globalTasks: globalTasks,
      };

      const targetDate = new Date(slot.date).getDate();
      const targetTeamId = user.teamViewPermissions[0]?.toString();
      const targetShiftTitle = shift.title;

      const slotExistsAndNeedUpdate = twoWeekData.find(
        (slotAllReadyExists: PopulateSlot) => {
          const existingDate = new Date(slotAllReadyExists.date).getDate();
          const hasTeam = slotAllReadyExists.shift.team?.some(
            (team: Team) => team._id === targetTeamId,
          );
          const hasTitle = slotAllReadyExists.shift.title === targetShiftTitle;

          return existingDate === targetDate && hasTeam && hasTitle;
        },
      );

      if (slotExistsAndNeedUpdate && slotExistsAndNeedUpdate._id) {
        slotExistsAndNeedUpdate.users = [
          ...slotExistsAndNeedUpdate.users,
          user,
        ];
        const response = await updateSlot(
          populatedSlotToDtoSlot(slotExistsAndNeedUpdate),
          slotExistsAndNeedUpdate._id.toString(),
        );
        setTwoWeekData((prev) =>
          prev.map((slot) => {
            return slot._id === response._id
              ? { ...slot, users: response.users }
              : slot;
          }),
        );
      } else {
        const response = await appState.createSlot(slot);
        setTwoWeekData((prev) => [...prev, response]);
      }
    },
    [twoWeekData],
  );

  const removeUserFromShift = useCallback(
    async (user: User, slot: PopulateSlot) => {
      if (!slot._id) throw new Error('Slot has no id');

      const res = await appState.removeUserFromSlot(
        user._id,
        slot._id,
        twoWeekData,
      );
      if (!res) throw new Error('Removing shift failed');
      if (res?.action === 'update') {
        setTwoWeekData((prev) => {
          return prev.map((slot) => {
            return slot._id === res.slotToUpdate?._id
              ? {
                  ...slot,
                  users: slot.users.filter((obj) =>
                    res.slotToUpdate?.users.includes(obj._id),
                  ),
                }
              : slot;
          });
        });
      } else {
        setTwoWeekData((prev) =>
          prev.filter((slot) => slot._id !== res?.slotToDelete._id),
        );
      }
    },
    [twoWeekData],
  );

  //The function addOrDeleteOrUpdateSlotToUser adding slot to user per shift only to admin |readonlyLead |departmentLead

  const canEdit = appState.userInfo?.role !== 'readonly';

  //used for copy and paste hotkeys
  //------------------------------------
  const getSelectedTarget = useCallback((): ShiftCellTarget | null => {
    const anchor = hotkeyNavigationController.selection.anchor;

    if (!hotkeyNavigationController.selection.isActive || !anchor) return null;

    const user = visibleUsers[anchor.rowIndex];
    const date = twoWeekIfNeed[anchor.colIndex];

    if (!user || !date) return null;

    return {
      userId: user._id,
      date: toDateKey(date),
    };
  }, [hotkeyNavigationController.selection, visibleUsers, twoWeekIfNeed]);

  const getCell = useCallback(
    (target: ShiftCellTarget): ShiftCell | null => {
      if (!twoWeekIfNeed) return null;

      const user = newUserList.find((u) => u._id === target.userId);
      const date = twoWeekIfNeed.find((d) => toDateKey(d) === target.date);
      if (!user || !date) return null;

      const teamId = user.teamViewPermissions?.[0];
      if (!teamId) return null;

      const slots = (slotsPerUser.get(user._id) ?? []).filter((slot) =>
        isSameCalendarDay(slot.date, date),
      );

      // const availableShiftIds = getAvailableShifts(
      //   popoverContent,
      //   teamId,
      //   date,
      // ).flatMap((shift) => (shift._id ? [String(shift._id)] : []));

      return {
        teamId,
        slots,
        canAssign: (shift) => canAssignShift(shift, date, teamId),
        canEdit,
      };
    },
    [newUserList, twoWeekIfNeed, slotsPerUser, canEdit],
  );

  const addShift = useCallback(
    async (target: ShiftCellTarget, shift: AnyShift): Promise<void> => {
      const user = newUserList.find((u) => u._id === target.userId);
      const date = twoWeekIfNeed.find((d) => toDateKey(d) === target.date);

      if (!user || !date) throw new Error('Destination not found');

      await addUserToShift(shift, user, date);
    },
    [newUserList, twoWeekIfNeed, addUserToShift],
  );

  const removeShift = useCallback(
    async (target: ShiftCellTarget, slot: PopulateSlot): Promise<void> => {
      const user = newUserList.find((u) => u._id === target.userId);
      if (!user) throw new Error('User not found');
      await removeUserFromShift(user, slot);
    },
    [newUserList, removeUserFromShift],
  );

  //------------------------------------

  const hotkeyShiftHistoryController = useShiftHistory({
    getCell,
    addShift,
    removeShift,
  });

  const hotkeyShiftDeleteController = useShiftDelete({
    getCell,
    removeShift,
    onApplied: hotkeyShiftHistoryController.record,
  });

  const hotkeyClipboardController = useShiftClipboard({
    getCell,
    addShift,
    onApplied: hotkeyShiftHistoryController.record,
  });

  const addOrDeleteOrUpdateSlotToUserV2 = useCallback(
    async (
      shift: Shift,
      user: User,
      date: Date,
      whatShiftExistInCell?: any[],
    ) => {
      const slotToUpdate: PopulateSlot = whatShiftExistInCell?.find(
        (slot: PopulatedSlot) => shift.title === slot.shift.title,
      );

      const target: ShiftCellTarget = {
        userId: user._id,
        date: toDateKey(date),
      };

      if (slotToUpdate && slotToUpdate._id) {
        try {
          await removeUserFromShift(user, slotToUpdate);
          hotkeyShiftHistoryController.record([
            {
              kind: 'remove',
              target,
              shift: slotToUpdate.shift,
            },
          ]);
        } catch (error) {
          console.error(error, 'error in TimeLineTable');
        }
      } else if (shift._id && slotToUpdate === undefined) {
        try {
          await addUserToShift(shift, user, date);
          hotkeyShiftHistoryController.record([
            {
              kind: 'add',
              target,
              shift,
            },
          ]);
        } catch (e) {
          console.error(e, 'error in TimeLineTable');
        }
      }
    },
    [
      twoWeekData,
      addUserToShift,
      removeUserFromShift,
      hotkeyShiftHistoryController.record,
    ],
  ); // Dépendance importante - mais on va améliorer cela

  const tableHotkeysCommands = useMemo(
    () => ({
      copyShift: {
        execute: () => {
          const target = getSelectedTarget();
          if (target) hotkeyClipboardController.copyFrom(target);
        },
        canExecute: () => {
          const target = getSelectedTarget();
          return target !== null;
        },
      },
      pasteShift: {
        execute: () => {
          const target = getSelectedTarget();
          if (target) void hotkeyClipboardController.pasteInto(target);
        },
        canExecute: () => {
          const target = getSelectedTarget();
          return target !== null;
        },
        allowRepeat: false,
      },
      deleteShift: {
        execute: () => {
          const target = getSelectedTarget();
          if (target) {
            console.log(
              '[delete] slots',
              getCell(target)?.slots.map((s) => s),
            );
          }

          if (target) void hotkeyShiftDeleteController.deleteFrom(target);
        },
        canExecute: () => {
          const target = getSelectedTarget();
          return target !== null;
        },
        allowRepeat: false,
      },
      cutShift: {
        execute: () => {
          const target = getSelectedTarget();
          if (!target) return;
          if (!hotkeyClipboardController.copyFrom(target)) return;
          void hotkeyShiftDeleteController.deleteFrom(target);
        },
        canExecute: () => {
          const target = getSelectedTarget();

          return target !== null;
        },
        allowRepeat: false,
      },
      undo: {
        execute: () => {
          void hotkeyShiftHistoryController.undo();
        },
        canExecute: () =>
          hotkeyShiftHistoryController.canUndo() &&
          !hotkeyClipboardController.isPasting,
        allowRepeat: false,
      },
      redo: {
        execute: () => {
          void hotkeyShiftHistoryController.redo();
        },
        canExecute: () =>
          hotkeyShiftHistoryController.canRedo() &&
          !hotkeyClipboardController.isPasting,
        allowRepeat: false,
      },
    }),
    [
      getSelectedTarget,
      hotkeyClipboardController.canCopyFrom,
      hotkeyClipboardController.canPasteInto,
      hotkeyClipboardController.pasteInto,
      hotkeyClipboardController.copyFrom,
      hotkeyShiftDeleteController.canDeleteFrom,
      hotkeyShiftDeleteController.deleteFrom,
      hotkeyShiftHistoryController.undo,
      hotkeyShiftHistoryController.redo,
      hotkeyShiftHistoryController.canUndo,
      hotkeyShiftHistoryController.canRedo,
    ],
  );

  const hotkeyRef = useTableHotkeys({
    navigate: hotkeyNavigationController.navigate,
    isSelectionActive: hotkeyNavigationController.selection.isActive,
    copyShift: tableHotkeysCommands.copyShift,
    pasteShift: tableHotkeysCommands.pasteShift,
    deleteShift: tableHotkeysCommands.deleteShift,
    cutShift: tableHotkeysCommands.cutShift,
    undo: tableHotkeysCommands.undo,
    redo: tableHotkeysCommands.redo,
  });

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const setScrollContainer = useCallback(
    (el: HTMLDivElement | null) => {
      scrollContainerRef.current = el;
      hotkeyRef(el);
    },
    [hotkeyRef],
  );

  // Horizontal scroll slider — same two-way pattern as the assign board:
  // dragging the slider pans the table, and table scrolling reports back so
  // the thumb follows. scrollLeft is negative in RTL, hence the negation.
  const [scrollPercent, setScrollPercent] = useState<number>(0);
  const [isDraggingSlider, setIsDraggingSlider] = useState(false);

  const handleSliderChange = useCallback((value: number) => {
    const clamped = Math.min(100, Math.max(0, value));
    setScrollPercent(clamped);
    setIsDraggingSlider(true);
    const el = scrollContainerRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll <= 0) return;
    el.scrollLeft = -(clamped / 100) * maxScroll;
  }, []);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const handleScroll = () => {
      if (isDraggingSlider) return;
      const maxScroll = el.scrollWidth - el.clientWidth;
      if (maxScroll <= 0) {
        setScrollPercent(0);
        return;
      }
      setScrollPercent((-el.scrollLeft / maxScroll) * 100);
    };
    el.addEventListener('scroll', handleScroll, { passive: true });
    return () => el.removeEventListener('scroll', handleScroll);
  }, [isDraggingSlider]);

  useEffect(() => {
    console.log(
      hotkeyNavigationController.currentRow,
      hotkeyNavigationController.currentCol,
    );
  }, [
    hotkeyNavigationController.currentRow,
    hotkeyNavigationController.currentCol,
  ]);

  useEffect(() => {
    const { error: clipboardError } = hotkeyClipboardController;
    if (clipboardError) console.log(clipboardError);

    const { error: deleteError } = hotkeyShiftDeleteController;
    if (deleteError) console.log(deleteError);
    const { message: historyError } = hotkeyShiftHistoryController;
    if (historyError) console.log(historyError);
  }, [
    hotkeyClipboardController.error,
    hotkeyShiftDeleteController.error,
    hotkeyShiftHistoryController.message,
  ]);

  const fetchActiveTeamShifts = async (): Promise<void> => {
    try {
      if (!appState.activeTeamId) {
        setPopoverContent([]);
        return;
      }

      const shifts = await getAllTeamsShifts([appState.activeTeamId]);
      setPopoverContent(shifts);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    if (permissions) {
      fetchActiveTeamShifts();
    }
  }, [permissions, appState.activeTeamId]);

  // The excel runs on the sidebar's controls: the team selector and the date
  // picked in the sidebar calendar (which defines the displayed columns).
  // Whenever either changes, the columns change — so the slots for that
  // team/range have to be fetched again, not just re-rendered.
  useEffect(() => {
    const activeId = appState.activeTeamId?.toString();
    if (!activeId) {
      setTwoWeekData([]);
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);

    getAllTeamSlots({
      teamIds: [activeId],
      startDate: twoWeekIfNeed[0],
      endDate: twoWeekIfNeed[twoWeekIfNeed.length - 1],
      includeShiftTypes: [],
      includeUsernames: [],
      socketId: appState.socketId,
      all: false,
    })
      .then((response) => {
        if (cancelled) return;
        setTwoWeekData(
          response.filter(
            (slot: PopulateSlot) => slot?.shift?.team != null,
          ),
        );
        setIsLoading(false);
      })
      .catch((e) => {
        console.error(e);
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [appState.activeTeamId, twoWeekIfNeed]);

  useEffect(() => {
    const filterMembers = activeTeam?.members
      ?.filter(
        (user: any) =>
          user.active &&
          (user.role === 'readonly' || user.role === 'teamLead') &&
          !getUserDataForTeam(user, activeTeam._id ?? '')?.archive,
      )
      .sort((a: any, b: any) => {
        if (a.role === 'teamLead' && b.role !== 'teamLead') return -1;
        if (a.role !== 'teamLead' && b.role === 'teamLead') return 1;
        return 0;
      });

    setNewUserList([
      ...(filterMembers ?? []).filter((x: any) => x.isonCall !== true),
      ...(filterMembers ?? []).filter((x: any) => x.isonCall === true),
    ]);
  }, [appState.userInfo, activeTeam]);

  useEffect(() => {
    console.log('[TimeLineTable] mount');

    return () => {
      console.log('[TimeLineTable] unmount');
    };
  }, []);

  // if (twoWeekData.length !== 0) {
  //   newUserList.map((user) => {
  //     slotsPerUser.set(user._id, []);
  //   });
  //   twoWeekData.map((slot) => {
  //     slot.users.map((userInSlot) => {
  //       if (slotsPerUser.has(userInSlot._id)) {
  //         slotsPerUser?.get(userInSlot._id)?.push(slot);
  //       }
  //     });
  //   });
  // }
  return (
    <div className={styles.body}>
      <ConfigProvider
        theme={{ token: { colorPrimary: '#26bfbf', colorTextLightSolid: '#ffffff' } }}
      >
        <FloatButton
          type="primary"
          icon={<DownloadOutlined />}
          tooltip="הורדה לאקסל"
          data-tour="excel-export"
          style={{ insetInlineEnd: 'calc(310px + 24px)' }}
          onClick={() =>
            handleGenerateExcelOfUsersTeam(
              appState,
              visibleUsers,
              team ?? '',
              twoWeekData,
              twoWeekIfNeed,
            )
          }
        />
      </ConfigProvider>

      <div className={styles['button-and-select-container']}>
        <div className={styles['sliderCenter']} data-tour="excel-slider">
          <Slider
            min={0}
            max={100}
            value={scrollPercent}
            onChange={handleSliderChange}
            onChangeComplete={() => setIsDraggingSlider(false)}
            tooltip={{ formatter: null }}
            style={{ width: '300px' }}
            className={styles['slider']}
            reverse
          />
        </div>
      </div>

      <ConfigProvider theme={TABLE_THEME}>
        <div
          className={styles['table-overflow']}
          ref={setScrollContainer}
          tabIndex={0}
          data-tour="excel-table"
          data-shift-table
        >
          <div
            className={styles['table']}
            style={{ width: permissions ? '200%' : '100%' }}
          >
            <div
              className={`${styles['row-container']} ${styles['sticky-header']}`}
            >
              <div className={styles['cell-team']}>
                {`איוש צוות ${team ?? ''}`}
              </div>
              {permissions
                ? twoWeekIfNeed.map((date, colIndex) => {
                    return (
                      <div
                        key={toDateKey(date)}
                        className={`${styles['days']} ${
                          isColSelected(colIndex) ? styles['days--selected'] : ''
                        }`}
                      >
                        <div className={styles['date-container']}>
                          {date.getDate()}/{date.getMonth() + 1}/
                          {date.getFullYear() % 100}
                        </div>
                        <div>{days[date.getDay()]}</div>
                      </div>
                    );
                  })
                : appState.dateRange?.map((date, colIndex) => {
                    return (
                      <div
                        key={toDateKey(date)}
                        className={`${styles['days']} ${
                          isColSelected(colIndex) ? styles['days--selected'] : ''
                        }`}
                      >
                        <div className={styles['date-container']}>
                          {date.getDate()}/{date.getMonth() + 1}/
                          {date.getFullYear() % 100}
                        </div>
                        <div>{days[date.getDay()]}</div>
                      </div>
                    );
                  })}
            </div>
            <div>
              {isLoading ? (
                <>
                  <div className={styles['portal-loading']}>
                    {' '}
                    <LoadingOutlined
                      style={{ fontSize: '8rem', color: 'white' }}
                    />
                    <div style={{ direction: 'rtl' }}>טוען נתונים... </div>
                  </div>
                </>
              ) : (
                visibleUsers?.map((user: User, idx, arr) => {
                  if (user.role === 'teamLead') {
                    checkIfTeamLeadExists.push(
                      user.teamViewPermissions[0]?.toString(),
                    );
                  }

                  return (
                    <React.Fragment key={user._id.toString()}>
                      <RowInTable
                        user={user}
                        rowIndex={idx}
                        onCellClick={hotkeyNavigationController.select}
                        popoverContent={popoverContent}
                        slotsPerUser={slotsPerUser.get(user._id) ?? NO_SLOTS}
                        addOrDeleteOrUpdateSlotToUser={
                          addOrDeleteOrUpdateSlotToUserV2
                        }
                        checkIfTeamLeadExists={checkIfTeamLeadExists}
                        displayAmountOfDays={twoWeekIfNeed}
                        hotkeyController={hotkeyNavigationController}
                      />
                    </React.Fragment>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </ConfigProvider>
      
    </div>
  );
});

export default TimeLineTable;
