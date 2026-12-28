import ConfigTableModal from './ConfigTableModal/ConfigTableModal';
import {
  ArrowDownOutlined,
  ArrowLeftOutlined,
  ArrowRightOutlined,
} from '@ant-design/icons';
import { Button, ConfigProvider, Input, Modal, Popover, Tooltip } from 'antd';
import { Header } from 'antd/es/layout/layout';
import {
  addWeeks,
  eachDayOfInterval,
  endOfWeek,
  startOfWeek,
  subWeeks,
} from 'date-fns';
import React, { FunctionComponent, useState, useEffect, useRef } from 'react';
import {
  getAllInterteamtables,
  getAllTeamSlots,
} from '../../services/apiService';
import { AppStateProvider, useAppState } from '../../state/appState';
import {
  User,
  IGroup,
  Team,
  Slot,
  IInterTeamTable,
  IInterTeamTablePopulate,
  IGroupPopulate,
  PopulatedSlot,
  Shift,
  PopulateShift,
  PopulateSlot,
} from '../../utils/types';
import styles from './DepartmentTable.module.css';
import { observer } from 'mobx-react';
import SelectedTable from './SelectedTable';
import html2canvas from 'html2canvas';
import { Workbook } from 'exceljs';
import { Types } from 'mongoose';
import PopoverContentComponent from './PopoverContentComponent ';
import {getTextColor} from '../../utils/getTextColor';

interface props {
  draftMode: boolean;
  interTeamTable: IInterTeamTablePopulate;
}
const DepartmentTable = observer((props: props) => {
  const appState = useAppState();

  const days = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];

  const [updateTheSlot, setUpdateTheSlot] = useState<boolean>(false);
  const [slotTable, setslotTable] = useState<PopulateSlot[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const fetchTeamSlots = async () => {
      const tableDisplay = props.interTeamTable;

      if (tableDisplay && tableDisplay.teams) {
        const teamSlots = await Promise.all(
          tableDisplay.teams.map(async (team: any) => {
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

    if (!props.draftMode) {
      fetchTeamSlots();
    }
  }, [appState.dateRange, props.interTeamTable, updateTheSlot]);

  useEffect(() => {
    appState.dateRange = eachDayOfInterval({
      start: startOfWeek(appState.selectedDate),
      end: endOfWeek(addWeeks(appState.selectedDate, 1)),
    });

    return () => {
      if (window.location.pathname !== '/protected/tables') {
        appState.dateRange = eachDayOfInterval({
          start: startOfWeek(appState.selectedDate),
          end: endOfWeek(appState.selectedDate),
        });
      }
    };
  }, []);

  const createSlot = (shift, date, user: User, teamToDispaly) => {
    try {
      appState.createSlot({
        shift: shift._id,
        date: date.toString(),
        users: [user._id],
        teamLeadNote: '',
      });
      setUpdateTheSlot(!updateTheSlot);
    } catch (error) {
      console.log(error);
    }
  };

  const actionOnUserToShift = (slot, user: User, toAddUser: boolean) => {
    try {
      if (toAddUser) {
        appState.updateSlot(
          { ...slot, users: [...slot.users, user] },
          slot._id.toString(),
        );
      } else {
        if (slot?._id) {
          appState.removeUserFromSlotTask(user._id.toString(), [
            slot?._id.toString(),
          ]);

          appState.removeFromTableUserFromSlot(
            user._id.toString(),
            slot?._id.toString(),
            slotTable,
          );
        }
      }
      setUpdateTheSlot(!updateTheSlot);
    } catch (error) {
      console.log(error);
    }
  };

  return (
    <div className={styles['table-container']}>
      <div>
        <div
          className={styles['row-container']}
          style={{
            position: 'sticky',
            top: 0,
            backgroundColor: 'white',
          }}
        >
          <div className={styles['cell-team']}>קיבוץ משמרת</div>
          <div className={styles['cell-team']}>שם משמרת</div>
          {appState.dateRange?.map((date: Date) => {
            return (
              <div className={styles['days']}>
                <div className={styles['date-container']}>
                  {date.getDate()}/{date.getMonth() + 1}/
                  {date.getFullYear() % 100}
                </div>
                <div className={styles['day-container']}>
                  {days[date.getDay()]}
                </div>
              </div>
            );
          })}
        </div>
        <div className={styles['col-container']} style={{ width: '100%' }}>
          <div className={styles['col-container']}>
            {props.interTeamTable?.groups?.map((group: IGroupPopulate) => {
              return (
                <div
                  className={styles['row-container']}
                  style={{ width: '100%' }}
                >
                  <div className={styles['groups-container']}>
                    {group.name.length > 16
                      ? group.name.substring(0, 16) + '...'
                      : group.name}
                  </div>
                  <div>
                    <div className={styles['names-shifts-container']}>
                      {group.shifts.map((shift: PopulateShift) => {
                        const teamName = shift.team[0]?.name
                          ? shift.team[0]?.name
                          : (appState?.myTeams
                              ?.find((t) => t._id === shift?.team[0]._id)
                              ?.name.toString() ?? 'No Data');

                        return (
                          <div style={{ display: 'flex' }}>
                            <div
                              className={styles['shift-box']}
                              style={{
                                background: shift.color,
                                color: getTextColor(shift.color),
                              }}
                            >
                              <span style={{ fontSize: 13, fontWeight: 700 }}>
                                {shift.title.length > 20 ? (
                                  <Tooltip title={shift.title}>
                                    <div>
                                      {shift.title.substring(0, 16) + '...'}
                                    </div>
                                  </Tooltip>
                                ) : (
                                  shift.title
                                )}
                                /
                              </span>
                              <span style={{ fontSize: 12 }}>
                                {teamName.length > 16 ? (
                                  <Tooltip title={teamName}>
                                    <div>
                                      {teamName.substring(0, 16) + '..'}
                                    </div>
                                  </Tooltip>
                                ) : (
                                  teamName
                                )}
                              </span>
                            </div>
                            {appState.dateRange?.map((date: Date) => {
                              const isSlot = slotTable.find(
                                (slot: PopulateSlot) => {
                                  if (slot) {
                                    const slotDate = new Date(slot.date);
                                    const slotTime = slotDate.getTime();
                                    const dateTime = date.getTime();
                                    return (
                                      slot &&
                                      slotTime === dateTime &&
                                      slot.shift?._id === shift?._id
                                    );
                                  }
                                },
                              );
                              const shiftDaysOfWeek = [
                                'sunday',
                                'monday',
                                'tuesday',
                                'wednesday',
                                'thursday',
                                'friday',
                                'saturday',
                              ];

                              const dayOfWeek: string =
                                shiftDaysOfWeek[date.getDay()];

                              const shiftAtTheDate =
                                (shift.daysOfWeek as string[]).includes(
                                  dayOfWeek,
                                ) || shift.nonRecurring;

                              const matchingSlotsWithFilterToShift =
                                slotTable.filter((slot) => {
                                  if (slot) {
                                    const slotDate = new Date(slot.date);
                                    const slotTime = slotDate.getTime();
                                    const dateTime = date.getTime();
                                    return (
                                      slotTime === dateTime &&
                                      slot.shift?.type === 'shift'
                                    );
                                  }
                                });

                              const matchingSlots = slotTable.filter((slot) => {
                                if (slot) {
                                  const slotDate = new Date(slot.date);
                                  const slotTime = slotDate.getTime();
                                  const dateTime = date.getTime();
                                  return slotTime === dateTime;
                                }
                              });

                              return (
                                <ConfigProvider
                                  theme={{
                                    components: {
                                      Popover: {
                                        borderRadius: 40,
                                        boxShadow:
                                          '0px 0px 10px rgba(0, 0, 0, 0.1)', 
                                      },
                                    },
                                  }}
                                >
                                  <Popover
                                    forceRender={true}
                                    color={'#2B2F3E'}
                                    placement='right'
                                    overlayInnerStyle={{ borderRadius: 20 }}
                                    style={{ height: '40%', borderRadius: 20 }}
                                    content={
                                      <PopoverContentComponent
                                        isSlot={isSlot}
                                        shift={shift}
                                        teamToDispaly={shift.team}
                                        matchingSlots={matchingSlots}
                                        searchTerm={searchTerm}
                                        setSearchTerm={setSearchTerm}
                                        createSlot={createSlot}
                                        actionOnUserToShift={
                                          actionOnUserToShift
                                        }
                                        date={date}
                                        matchingSlotsWithFilterToShift={
                                          matchingSlotsWithFilterToShift
                                        }
                                      />
                                    }
                                    title={
                                      <div
                                        style={{
                                          textAlign: 'center',
                                          color: 'white',
                                          fontSize: 20,
                                        }}
                                      >
                                        <label>
                                          {shift.team
                                            .map((t) => t.name)
                                            .join('/')}
                                          -
                                          {isSlot
                                            ? isSlot.shift.title
                                            : shift.title}
                                        </label>
                                      </div>
                                    }
                                    trigger={
                                      !props.draftMode
                                        ? shiftAtTheDate
                                          ? 'click'
                                          : 'contextMenu'
                                        : 'contextMenu'
                                    }
                                  >
                                    {
                                      <div
                                        className={
                                          styles[
                                            shiftAtTheDate
                                              ? 'slot-container'
                                              : 'slot-container-disable'
                                          ]
                                        }
                                      >
                                        {!props.draftMode &&
                                          isSlot?.shift.team[0]._id ===
                                            shift.team[0]._id && (
                                            <span
                                              className={
                                                styles['user-from-team']
                                              }
                                            >
                                              {isSlot &&
                                                isSlot?.users?.length > 0 && (
                                                  <React.Fragment>
                                                    {isSlot?.users.map(
                                                      (user: User) => {
                                                        return (
                                                          <div>{user.name}</div>
                                                        );
                                                      },
                                                    )}
                                                  </React.Fragment>
                                                )}
                                            </span>
                                          )}
                                        {!shiftAtTheDate && (
                                          <span
                                            style={{
                                              fontSize: 12,
                                              color: 'red',
                                              fontWeight: 400,
                                            }}
                                          >
                                            לא ניתן לשבץ
                                          </span>
                                        )}
                                      </div>
                                    }
                                  </Popover>
                                </ConfigProvider>
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
});

export default DepartmentTable;
