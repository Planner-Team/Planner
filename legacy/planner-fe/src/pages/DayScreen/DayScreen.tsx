import { Calendar, dateFnsLocalizer, HeaderProps } from 'react-big-calendar';
import {
  IInterTeamTablePopulate,
  PopulateSlot,
  Slot,
  SlotTask,
} from '../../utils/types';
import { format } from 'date-fns';
import parse from 'date-fns/parse';
import startOfWeek from 'date-fns/startOfWeek';
import getDay from 'date-fns/getDay';
import enUS from 'date-fns/locale/he';
import moment from 'moment';
import './DayScreen.scss';
import React, { useState, useEffect, useRef } from 'react';
import { Button, Carousel, ConfigProvider, Modal, Popconfirm } from 'antd';
import TaskModal from '../../pages/TeamPlan/TaskModal/TaskModal';
import { observer } from 'mobx-react';
import { useAppState } from '../../state/appState';
import {
  getAllInterteamtables,
  getAllTeamSlots,
  getSlotTaskById,
} from '../../services/apiService';
import { specialDates } from '../../utils/specialDates';
import ConfigTableModal from '../DepartmentTable/ConfigTableModal/ConfigTableModal';
import { LeftOutlined, PlusOutlined, RightOutlined } from '@ant-design/icons';
import 'antd/dist/reset.css'; // pour Ant Design v5
import { toJS } from 'mobx';
import { getTextColor } from '../../utils/getTextColor';
import dayjs from 'dayjs';
const locales = {
  he: enUS,
};

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek,
  getDay,
  locales,
});

const DayDetails: React.FC<HeaderProps> = ({ date, label }) => {
  const dayOfWeek = label.replace(/\d+/g, '');
  const dayOfMonth = moment(date).format('D');

  return (
    <div
      style={{
        textAlign: 'center',
        color: 'gray',
        fontSize: '1.2em',
      }}
    >
      <div>{dayOfWeek}</div>
      <div style={{ fontSize: '2.5em' }}>{dayOfMonth}</div>
    </div>
  );
};

const WeekEventDisplay = ({ event }) => {
  return (
    <div style={{ marginLeft: '10px' }}>
      <div style={{ fontWeight: 'bold' }}>{event.title}</div>
      <div
        style={{ display: 'flex', flexDirection: 'column', marginTop: '10px' }}
      >
        {event.users?.map((user) => {
          return <div>{user.name ?? user.user.name}</div>;
        })}
      </div>
    </div>
  );
};

const MyCalendar = observer(
  ({ isBlock, table, setInterTeamTables }) => {
    const appState = useAppState();
    const [combinedEvents, setCombinedEvents] = useState<any[]>([]);
    const [slotTask, setSlotTask] = useState<SlotTask | null>(null);
    const [slot, setSlot] = useState<Slot | null>(null);
    const [selectedEvent, setSelectedEvent] = useState(null);
    const [typeOfShift, setTypeOfShift] = useState('');
    const [slotTable, setslotTable] = useState<PopulateSlot[]>([]);
    const [isOpenDeleteModal, setIsOpenDeleteModal] = useState<boolean>(false);
    const [isOpenModal, setIsOpenModal] = useState<boolean>(false);
    const [toUpdate, setToUpdate] = useState<boolean>(false);
    const [theTable, setTheTable] = useState(table);
    const [modalMode, setModalMode] = useState('');
    useEffect(() => {
      if (appState.allSlots) {
        appState.getSlotTaskByIds(
          appState.allSlots?.map((slot) => (slot._id ?? 1).toString()),
        );
      }
    }, [appState.selectedDate]);

    const handleSelectEvent = (event) => {
      getSlotTaskById(event._id, appState.socketId).then((response) => {
        if (response?.length > 0) {
          setSlotTask(response[0]);
        }
        setSlot(event);
        setSelectedEvent(event);
        setTypeOfShift(event.shift.type);
      });
    };

    const handleCloseModal = () => {
      setSelectedEvent(null);
      setSlotTask(null);
    };

    const calendarRef = useRef<HTMLDivElement>(null);
    const handleDeleteTable = async () => {
      await appState.deleteTable(table._id);
      setInterTeamTables((prev) => {
        const newTables = prev.filter((t) => t._id !== table._id);
        return newTables;
      });
      setToUpdate(!toUpdate);
    };
    useEffect(() => {
      if (calendarRef.current) {
        const scrollContainer = calendarRef.current.querySelector(
          '.rbc-time-content',
        ) as HTMLElement;
        if (scrollContainer) {
          const totalHeight = scrollContainer.scrollHeight;
          const visibleHeight = scrollContainer.clientHeight;
          const scrollToPositin = totalHeight - visibleHeight;

          scrollContainer.scrollTop = scrollToPositin;
        }
      }
    }, []);

    useEffect(() => {
      if (!isBlock) {
        appState.fetchAllSlots(
          dayjs(appState.selectedDate).subtract(1, 'day').toDate(),
          appState.selectedDate
        );
      }
    }, [appState.userInfo?.role]);
    useEffect(() => {
      console.log('=== useEffect triggered ===');

      const fetchTeamSlots = async () => {
        if (isBlock && theTable) {
          // console.log(theTable.teams);
          const teamSlots = await Promise.all(
            theTable.teams.map(async (team: any) => {
              return await getAllTeamSlots({
                teamIds: [team],
                startDate: appState?.dateRange[0],
                endDate: appState?.dateRange[appState?.dateRange.length - 1],
                includeShiftTypes: ['shift'],
                includeUsernames: [],
                socketId: appState.socketId,
              });
            }),
          );

          const result: PopulateSlot[] = teamSlots?.flat() as PopulateSlot[];
          setslotTable(result);
        }
      };
      if (isBlock) {
        fetchTeamSlots();
      }
    }, [appState.dateRange, toUpdate, theTable]);

    useEffect(() => {
      if (appState.allSlots && !isBlock) {
        const events = appState.allSlots
          ?.filter((e) => e?.shift?.type === 'shift')
          ?.filter((slot) =>
            appState.selectedTeams.includes(slot?.shift.team[0]?.name),
          )
          ?.map((event) => {
            const newDate = new Date(event.date);
            const date = new Date(newDate.setHours(0));
            if (
              appState.displayPermission &&
              appState.displayPermission.active &&
              new Date(event.date) >=
              new Date(appState.displayPermission.date) &&
              appState.userInfo?.role === 'readonly'
            ) {
              return;
            } else {
              const startHour = parseInt(event.shift?.startTime.split(':')[0]);
              const startMin = parseInt(event.shift?.startTime.split(':')[1]);
              const endHour = parseInt(event.shift?.endTime.split(':')[0]);
              const endMin = parseInt(event.shift?.endTime.split(':')[1]);
              const start = new Date(date.setHours(startHour, startMin));
              let end = new Date(date.setHours(endHour, endMin));

              if (endHour === 0 && endMin === 0) {
                end = new Date(date.setHours(23, 59));
              }
              if (
                (startHour > endHour ||
                  (startHour == endHour && startMin > endMin)) &&
                endHour !== 0 &&
                endMin !== 0
              ) {
                let date2 = new Date(date);
                const nextDate = new Date(date2.setDate(date2.getDate() + 1));

                return [
                  {
                    start: start,
                    end: new Date(date.setHours(23, 59)),
                    title:
                      event?.shift.team[0]?.name + ' - ' + event.shift?.title,
                    color: event.shift?.color,
                    ...event,
                  },
                  {
                    start: new Date(nextDate.setHours(0, 1)),
                    end: new Date(nextDate.setHours(endHour, endMin)),
                    title:
                      event?.shift.team[0]?.name + ' - ' + event.shift?.title,
                    color: event.shift?.color,
                    ...event,
                  },
                ];
              } else {
                return {
                  start: start,
                  end: end,
                  title:
                    event?.shift.team[0]?.name + ' - ' + event.shift?.title,
                  color: event.shift?.color,
                  ...event,
                };
              }
            }
          })
          .flat();

        setCombinedEvents(events);
      }
    }, [appState.allSlots, appState.selectedDate, appState.selectedTeams]);

    useEffect(() => {
      if (isBlock) {
        const events = slotTable
          ?.filter((e) => e?.shift?.type === 'shift')
          ?.filter((slot) => {
            if (
              slot.shift.isOperational &&
              appState.isOperationalSlots.includes('operational')
            ) {
              return slot;
            } else if (
              !slot.shift.isOperational &&
              appState.isOperationalSlots.includes('not-operational')
            ) {
              return slot;
            } else return false;
          })
          // ?.filter(slot => appState.selectedTeams.includes(slot?.shift.team[0]?.name))
          ?.map((event) => {
            const newDate = new Date(event.date);
            const date = new Date(newDate.setHours(0));
            if (
              appState.displayPermission &&
              appState.displayPermission.active &&
              new Date(event.date) >=
              new Date(appState.displayPermission.date) &&
              appState.userInfo?.role === 'readonly'
            ) {
              return;
            } else {
              const startHour = parseInt(event.shift?.startTime.split(':')[0]);
              const startMin = parseInt(event.shift?.startTime.split(':')[1]);
              const endHour = parseInt(event.shift?.endTime.split(':')[0]);
              const endMin = parseInt(event.shift?.endTime.split(':')[1]);
              const start = new Date(date.setHours(startHour, startMin));
              let end = new Date(date.setHours(endHour, endMin));

              if (endHour === 0 && endMin === 0) {
                end = new Date(date.setHours(23, 59));
              }
              if (
                (startHour > endHour ||
                  (startHour == endHour && startMin > endMin)) &&
                endHour !== 0 &&
                endMin !== 0
              ) {
                let date2 = new Date(date);
                const nextDate = new Date(date2.setDate(date2.getDate() + 1));

                return [
                  {
                    start: start,
                    end: new Date(date.setHours(23, 59)),
                    title:
                      event?.shift.team[0]?.name + ' - ' + event.shift?.title,
                    color: event.shift?.color,
                    ...event,
                  },
                  {
                    start: new Date(nextDate.setHours(0, 1)),
                    end: new Date(nextDate.setHours(endHour, endMin)),
                    title:
                      event?.shift.team[0]?.name + ' - ' + event.shift?.title,
                    color: event.shift?.color,
                    ...event,
                  },
                ];
              } else {
                return {
                  start: start,
                  end: end,
                  title:
                    event?.shift.team[0]?.name + ' - ' + event.shift?.title,
                  color: event.shift?.color,
                  ...event,
                };
              }
            }
          })
          .flat();

        setCombinedEvents(events);
      }
    }, [slotTable, appState.isOperationalSlots]);

    useEffect(() => {
      setTheTable(table);
    }, [table?._id, table?.name, table?.teams]);

    const customClass = appState.displayType === 'day' ? 'custom-day-class' : '';
    return (
      <div
        className={
          appState.displayType === 'day'
            ? 'day-calender'
            : appState.bigCalendar
              ? 'very-big-calendar'
              : 'big-calendar'
        }
        ref={calendarRef}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'row-reverse',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div
            style={{
              display: 'flex',
              direction: 'rtl',
              gap: '0.2vw',
              padding: '0px 17px',
              alignItems: 'center',
            }}
          >
            <span style={{ fontWeight: 'bold', fontSize: '18px' }}>
              {theTable.name}:
            </span>
            {theTable.teams.map((team) => {
              let name = appState.myTeams.find((t) => t._id === team)?.name;
              return <div style={{ fontSize: '17px' }}>{name},</div>;
            })}
          </div>
          {/* <div>
            <Button
              onClick={() => {
                setModalMode('update');
                setIsOpenModal(true);
              }}
            >
              עדכון טבלה
            </Button>

            <Popconfirm
              open={isOpenDeleteModal}
              title="האם אתה בטוח למחוק את הטבלה"
              onConfirm={() => {
                handleDeleteTable();
                setIsOpenDeleteModal(false);
              }}
              onCancel={() => setIsOpenDeleteModal(false)}
            >
              <Button
                style={{ backgroundColor: 'black', color: 'white' }}
                onClick={() => setIsOpenDeleteModal(true)}
              >
                מחיקת טבלה
              </Button>
            </Popconfirm>
          </div> */}
        </div>
        {
          <Calendar
            style={{
              backgroundColor: appState.displayType !== 'week' ? '#f7faff' : '',
            }}
            localizer={localizer}
            rtl
            eventPropGetter={(event) => {
              return {
                className: 'event-dot',
                style: {
                  border: 'none',
                  backgroundColor:
                    event.color === 'white' ? 'blue' : event.color,
                  boxShadow: '0px 1px 3px rgba(0, 0, 0, 0.1)',
                  color: getTextColor(event.color),
                },
              };
            }}
            components={{
              day: {
                header: DayDetails,
                event: WeekEventDisplay,
              },
            }}
            culture="he"
            className={customClass}
            defaultView={appState.displayType}
            date={appState.selectedDate}
            view={appState.displayType}
            popup={true}
            events={combinedEvents}
            onSelectEvent={handleSelectEvent}
            startAccessor="start"
            endAccessor="end"
            scrollToTime={new Date(2024, 8, 20, 8, 0)}
            views={['day', 'week', 'month']}
            toolbar={false}
          />
        }
        <div>
          <Button
            onClick={() => {
              setModalMode('update');
              setIsOpenModal(true);
            }}
          >
            עדכון טבלה
          </Button>

          <Popconfirm
            open={isOpenDeleteModal}
            title="האם אתה בטוח למחוק את הטבלה"
            onConfirm={() => {
              handleDeleteTable();
              setIsOpenDeleteModal(false);
            }}
            onCancel={() => setIsOpenDeleteModal(false)}
          >
            <Button
              style={{ backgroundColor: 'black', color: 'white' }}
              onClick={() => setIsOpenDeleteModal(true)}
            >
              מחיקת טבלה
            </Button>
          </Popconfirm>
        </div>
        <ConfigTableModal
          key={0}
          isOpen={isOpenModal}
          handleClose={() => setIsOpenModal(false)}
          mode={modalMode}
          table={modalMode === 'update' ? theTable : undefined}
          setToUpdate={setToUpdate}
          setTheTable={setTheTable}
          isBlock={true}
        />
        <ConfigProvider>
          <Modal
            width="25%"
            height="50%"
            open={selectedEvent !== null}
            footer={null}
            onCancel={handleCloseModal}
          >
            <TaskModal
              slotTask={slotTask}
              slot={slot}
              userInfo={appState.userInfo}
              handleCloseModal={handleCloseModal}
              typeOfShift={typeOfShift}
              // forAdmin={true}
            />
          </Modal>
        </ConfigProvider>
      </div>
    );
  },
);
const DayScreen = () => {
  const [isOpenModal, setIsOpenModal] = useState<boolean>(false);
  const [stepKey, setStepKey] = useState<number>(0);
  const [interTeamTables, setInterTeamTables] = useState<
    IInterTeamTablePopulate[]
  >([]);

  const [modalMode, setModalMode] = useState('');
  const appState = useAppState();

  useEffect(() => {
    const fetchTables = async () => {
      const AllInterteamtables = await getAllInterteamtables(true);
      setInterTeamTables(AllInterteamtables);
    };
    fetchTables();
  }, [appState.userInfo?.role]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: 'auto' }}>
      <Button
        type="default"
        icon={<PlusOutlined />}
        onClick={() => {
          setModalMode('create');
          setIsOpenModal(true);
        }}
      >
        יצירת טבלה
      </Button>
      {interTeamTables.length > 0 ? (
        <Carousel arrows infinite={false} style={{ height: 930 }}>
          {interTeamTables.map((table) => (
            <MyCalendar
              table={table}
              isBlock={true}
              setInterTeamTables={setInterTeamTables}
            />
          ))}
        </Carousel>
      ) : (
        <></>
      )}

      <ConfigTableModal
        key={stepKey}
        isOpen={isOpenModal}
        handleClose={() => setIsOpenModal(false)}
        mode={modalMode}
        // table={modalMode === 'update' ? interTeamTablesDisplay : undefined}
        // setToUpdate={setToUpdate}
        setInterTeamTables={setInterTeamTables}
        isBlock={true}
      />
    </div>
  );
};

export default DayScreen;
