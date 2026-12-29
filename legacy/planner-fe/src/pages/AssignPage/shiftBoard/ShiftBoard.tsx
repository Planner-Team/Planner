import { useEffect, useRef, useState } from 'react';
import styles from './shiftBoard.module.css';
import { PopulateSlot, SlotTask } from '../../../utils/types';
import { he } from 'date-fns/locale/he';
import { format, isSameDay } from 'date-fns';
import { Card, Modal, message } from 'antd';
import { observer, useLocalObservable } from 'mobx-react';
import { populatedSlotToDtoSlot, useAppState } from '../../../state/appState';
import getUserDataForTeam from '../../../utils/archiveState';
import { getSlotTaskById } from '../../../services/apiService';
import TaskModal from '../../TeamPlan/TaskModal/TaskModal';
import { specialDates } from '../../../utils/specialDates';
import ShiftCard from '../ShiftCard/ShiftCard';
import { indexFirst, slotKey, userDayKey } from '../../../utils/lookup';

type Props = {
  slots: PopulateSlot[];
  type: 'shift' | 'chore' | 'absence';
};

const ShiftBoard = observer((props: Props) => {
  const appState = useAppState();
  const [slot, setSlot] = useState<any>({});
  const [selectedSlots, setSelectedSlots] = useState<PopulateSlot[]>([]);
  const [isFocus, setIsFocus] = useState<number[]>([]);
  const [slotTask, setSlotTask] = useState<SlotTask | null>(null);
  const [typeOfShift, setTypeOfShift] = useState('');
  const UserPerDays: string[] = [
    'sunday',
    'monday',
    'tuesday',
    'wednesday',
    'thursday',
    'friday',
    'saturday',
  ];
  const [selectedEvent, setSelectedEvent] = useState<boolean>(false);
  if (props.type === 'shift') {
    props.slots.sort((a: PopulateSlot, b: PopulateSlot) => {
      return a.shift?.nonRecurring === b.shift?.nonRecurring
        ? 0
        : a.shift?.nonRecurring
          ? 1
          : -1;
    });
  }

  const lookups = useLocalObservable(() => ({
    get absenceByUserDay() {
      return indexFirst(appState.usersInAbsence, (a) =>
        a.usersId.map((id) => userDayKey(id, a.date)),
      );
    },
    get choreByUserDay() {
      return indexFirst(appState.usersInChore, (c) =>
        c.usersId.map((id) => userDayKey(id, c.date)),
      );
    },
  }));
  const handleCloseModal = () => {
    setSelectedEvent(false);
    setSlotTask(null);
  };

  const handleSelectEvent = (slot) => {
    getSlotTaskById(slot?._id, appState.socketId).then((response) => {
      if (response?.length > 0) {
        setSlotTask(response[0]);
      }
      setSlot(slot);
      setSelectedEvent(true);
      setTypeOfShift(slot.shift.type);
    });
  };

  const allUserInSlotLength = Array(7)
    .fill('')
    .map((day, index) => {
      const activeUserIds = appState
        .activeUserOnSpecificDay(index)
        .map((user) => user._id);
      let users: string[] = [];
      let usersAbsence: string[] = [];
      props.slots
        ?.filter((slot) => {
          return (
            new Date(slot.date).getDay() === index &&
            slot.shift?.type === 'absence' &&
            slot.shift?.title === 'חופשה' &&
            appState.dateRange.some((date) => {
              return (
                date.getTime() ===
                new Date(new Date(slot.date).setHours(0)).getTime()
              );
            })
          );
        })
        ?.map((slot) => {
          usersAbsence = [
            ...usersAbsence,
            ...slot.users
              .filter((user) => activeUserIds.includes(user._id))
              .map((user) => user._id),
          ];
        });
      props.slots
        ?.filter((slot) => {
          return (
            new Date(slot.date).getDay() === index &&
            slot.shift?.type === 'shift' &&
            appState.dateRange?.some((date) => {
              return (
                date.getTime() ===
                new Date(new Date(slot.date).setHours(0)).getTime()
              );
            })
          );
        })
        .map((slot) => {
          users = [
            ...users,
            ...slot.users
              .filter(
                (user) =>
                  !getUserDataForTeam(user, appState.activeTeamId ?? '')
                    .archive,
              )
              .map((user) => user._id),
          ];
        });
      return Math.max(
        0,
        activeUserIds.length - usersAbsence.length - new Set(users).size,
      );
    });

  useEffect(() => {
    setSelectedSlots((prevState) => {
      if (prevState.length === 0) return prevState;
      return prevState
        .map((obj) =>
          props.slots?.find((slot) => slotKey(slot) === slotKey(obj)),
        )
        .filter((slot): slot is PopulateSlot => Boolean(slot));
    });
  }, [props.slots]);

  // A selection belongs to one board type and one visible date range - clear it
  // when either changes so a drop never assigns to off-screen dates.
  const selectionScopeKey = `${props.type}|${appState.dateRange[0]?.getTime() ?? ''}-${
    appState.dateRange[appState.dateRange.length - 1]?.getTime() ?? ''
  }`;
  const selectionScopeRef = useRef(selectionScopeKey);
  useEffect(() => {
    if (selectionScopeRef.current !== selectionScopeKey) {
      selectionScopeRef.current = selectionScopeKey;
      setSelectedSlots([]);
    }
  }, [selectionScopeKey]);

  // Clicking anywhere outside a shift card's selectable header clears the
  // multi-selection (both selected cards and right-clicked days). Header
  // clicks stop propagation so they can still toggle cards individually;
  // using 'click' (not mousedown) keeps the selection intact while dragging
  // a user onto the selected cards/days.
  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target as Element | null;
      if (target?.closest('[data-tour="assign-slot-header"]')) return;
      setSelectedSlots((prev) => (prev.length ? [] : prev));
      setIsFocus((prev) => (prev.length ? [] : prev));
    };
    document.addEventListener('click', handleOutsideClick);
    return () => document.removeEventListener('click', handleOutsideClick);
  }, []);

  const isSlotSelected = (target: PopulateSlot) =>
    selectedSlots.some((obj) => slotKey(obj) === slotKey(target));

  const assignUserToSlot = (target: PopulateSlot, user: any) => {
    if (target.users.some((u: any) => u._id === user._id)) return false;

    if (target._id) {
      getSlotTaskById(target._id, appState.socketId).then((response) => {
        if (response?.length > 0) {
          const slotTask = response[0];
          appState.updateSlotTasks(slotTask._id, {
            ...slotTask,
            taskByUser: [
              ...(slotTask?.taskByUser ?? []),
              {
                user,
                tasks: [{ task: '', completed: false }],
              },
            ],
          });
        }
      });

      appState.updateSlot(
        {
          ...target,
          users: [...target.users, user],
        },
        target._id.toString(),
      );
    } else {
      const globalTasks = target.shift.dailyTasks
        ? target.shift.dailyTasks
            .filter(
              (dailyTask) =>
                dailyTask.day ===
                format(new Date(target.date), 'EEEE').toLowerCase(),
            )
            .map((dailyTask) =>
              dailyTask.tasks.map((task) => ({
                task,
                completed: false,
              })),
            )
            .flat()
        : [];
      appState.createSlot({
        ...populatedSlotToDtoSlot(target),
        users: [...target.users.map((u) => u._id), user._id],
        teamLeadNote: '',
        globalTasks: globalTasks,
      });
    }
    return true;
  };

  async function DropHandler(
    e: any,
    dropSlot: PopulateSlot | null,
    dates: Date[] | null,
  ) {
    e.preventDefault();
    try {
      const data = JSON.parse(e.dataTransfer.getData('text'));
      // onCall can only be assigned to days covered by their activeDates.
      // Blocks both single-slot drops and the multi-day (selected slots) drop.
      if (
        data.type === 'shift' &&
        data.user?.isonCall === true &&
        Array.isArray(data.user.activeDates)
      ) {
        const targetDates: Date[] = dropSlot
          ? isSlotSelected(dropSlot)
            ? selectedSlots.map((s) => new Date(s.date))
            : [new Date(dropSlot.date)]
          : (dates ?? []).map((d) => new Date(d));
        const inactiveDate = targetDates.find((date) => {
          return !data.user.activeDates.some((active: any) =>
            (active.date ?? []).some((d: any) => {
              return (
                new Date(new Date(d).setHours(0, 0, 0, 0)).getTime() ===
                new Date(date).setHours(0, 0, 0, 0)
              );
            }),
          );
        });
        if (inactiveDate) {
          message.error(
            `המשתמש אינו פעיל בתאריך ${format(inactiveDate, 'dd/MM')} ולא ניתן לשבצו`,
          );
          return;
        }
      }
      if (data.type === 'shift' && dropSlot) {
        const alreadyInDropSlot = dropSlot.users.some(
          (user: any) => user._id === data.user._id,
        );
        if (!alreadyInDropSlot && slot) {
          if (data.from === 'userCard') {
            // Dropping on a selected card assigns the user to every selected slot.
            const targets = isSlotSelected(dropSlot)
              ? selectedSlots
              : [dropSlot];
            let skipped = 0;
            targets.forEach((target) => {
              if (!assignUserToSlot(target, data.user)) skipped += 1;
            });
            if (skipped > 0) {
              const text =
                targets.length > 1
                  ? `המשתמש שובץ כבר ב-${skipped} משמרות מהבחירה`
                  : 'המשתמש שובץ כבר למשמרת הנוכחית';
              if (targets.length > 1) message.warning(text);
              else message.error(text);
            }
          } else {
            if (dropSlot._id) {
              appState.updateSlot(
                {
                  ...dropSlot,
                  users: [...dropSlot.users, data.user],
                },
                dropSlot._id.toString(),
              );

              appState.removeUserFromSlot(data.user._id, data.from);
            }
          }
        } else {
          message.error('המשתמש שובץ כבר למשמרת הנוכחית');
        }
      } else if (data.type === 'slot' && data.from === 'userCard') {
        const { slot } = data;

        const chores = props.slots?.filter(
          (slot) => slot.shift?.type === props.type,
        );
        dates?.forEach((date) => {
          const slotsDate = chores.map((slot) => new Date(slot.date).getDate());

          const slotsId = chores
            .filter((slot) => new Date(slot.date).getDate() === date?.getDate())
            .map((slot) => slot.shift._id);

          if (
            (date && !slotsDate.includes(date.getDate())) ||
            !slotsId.includes(slot._id)
          ) {
            if (date && appState.activeTeamId) {
              appState.createSlot({
                // שולחים את מזהה המשמרת ולא את האובייקט המלא
                shift: slot._id,
                date: date.toString(),
                users: [],
                teamLeadNote: '',
              });
            }
          } else {
            message.error('המשימה קיימת כבר ביום הזה');
          }
        });
      }
    } catch (err) {
      console.log(err);
    }
  }

  return (
    <div className={`${styles['container']}`}>
      {appState.dateRange.map((day, index) => {
        return (
          <Card
            styles={{
              body: {
                padding: '0.4vw',
                display: 'flex',
                flexDirection: 'column',
                height:
                  props.type === 'shift'
                    ? 'calc(100% - 7vh)'
                    : 'calc(100% - 6vh)',
                overflow: 'hidden',
              },
              header: {
                minHeight: 'auto',
                padding: '0',
              },
            }}
            title={
              <div
                style={{
                  width: '100%',
                  height: '7vh',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <div style={{ fontSize: 15 }}>
                  {specialDates.some((specialDate) =>
                    specialDate.dates.includes(format(day, 'dd/MM')),
                  )
                    ? `${
                        specialDates.find((specialDate) =>
                          specialDate.dates.includes(format(day, 'dd/MM')),
                        )?.name
                      }`
                    : ''}
                </div>
                <div
                  data-tour="assign-day-header"
                  title="לחיצה ימנית בוחרת את היום (אפשר לבחור כמה ימים יחד)"
                  className={`${styles['day']} ${isFocus.includes(index) ? styles['focus'] : ''}`}
                >
                  <span className={styles['hebrew']}>
                    {format(day, 'EEEE', { locale: he })}
                  </span>
                  <span className={styles['latine']}>
                    {format(day, 'dd/MM')}
                  </span>
                </div>
              </div>
            }
            size="small"
            onContextMenu={(e) => {
              e.preventDefault();
              setSelectedSlots([]);

              setIsFocus((prevState) => {
                if (prevState.includes(index)) {
                  return prevState.filter((i) => i !== index);
                } else {
                  return [...prevState, index];
                }
              });
            }}
            onDragOver={(e) => {
              if (appState.filteredUsers.length === 0) e.preventDefault();
            }}
            onDrop={(e) => {
              if (appState.filteredUsers.length === 0) {
                let dates: Date[] = [];
                dates.push(appState.dateRange[index]);

                isFocus.forEach((focusedIndex) => {
                  const focusedDate = appState.dateRange[focusedIndex];
                  if (!dates.includes(focusedDate)) {
                    dates.push(focusedDate);
                  }
                });

                DropHandler(e, null, dates);
              }
            }}
            className={`${styles['row']}  ${isFocus.includes(index) ? styles['focus-row'] : ''}`}
          >
            <div className={styles['shifts']}>
              {props.slots?.map((slot) => {
                if (
                  isSameDay(slot?.date, day) &&
                  slot?.shift?.type === props.type
                )
                  return (
                    <ShiftCard
                      handleSelectEvent={handleSelectEvent}
                      key={
                        slot._id
                          ? slot._id?.toString()
                          : `${slot.shift?._id}-${day.getTime()}`
                      }
                      selectedSlots={selectedSlots}
                      type={props.type}
                      absenceByUserDay={lookups.absenceByUserDay}
                      choreByUserDay={lookups.choreByUserDay}
                      dropHandler={DropHandler}
                      setSelectedSlots={setSelectedSlots}
                      isFocus={isFocus}
                      setIsFocus={setIsFocus}
                      index={index}
                      slot={slot}
                    />
                    // <div
                    //   key={
                    //     slot._id
                    //       ? slot._id?.toString()
                    //       : `${slot.shift?._id}-${day.getTime()}`
                    //   }
                    //   style={{ height: 40 }}
                    // ></div>
                  );
              })}
            </div>

            {props.type === 'shift' && (
              <div className={styles['without-shift-count']}>
                <div className={styles['without-shift-number']}>
                  {
                    UserPerDays.map((day, indexc) => {
                      return allUserInSlotLength[indexc];
                    })[index]
                  }
                </div>
                <div className={styles['without-shift-label']}>ללא משמרת</div>
              </div>
            )}
          </Card>
        );
      })}
      <Modal
        width="25%"
        height="50%"
        visible={selectedEvent}
        footer={null}
        onCancel={handleCloseModal}
      >
        <TaskModal
          slotTask={slotTask}
          slot={slot}
          userInfo={appState.userInfo}
          handleCloseModal={handleCloseModal}
          typeOfShift={typeOfShift}
        />
      </Modal>
    </div>
  );
});

export default ShiftBoard;
