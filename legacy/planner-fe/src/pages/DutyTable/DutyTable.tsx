import {
  ArrowDownOutlined,
  ArrowLeftOutlined,
  ArrowRightOutlined,
  DownloadOutlined,
} from '@ant-design/icons';
import { Button, ConfigProvider, Input, Modal, Popover, Tooltip } from 'antd';
import { Header } from 'antd/es/layout/layout';
import { addWeeks, eachDayOfInterval, endOfWeek, startOfWeek } from 'date-fns';
import React, { useState, useEffect } from 'react';
import { getPlanning, getShiftssection } from '../../services/apiService';
import { useAppState } from '../../state/appState';
import {
  Slot,
  PopulatedSlot,
  Shift,
  PopulateSlot,
  PopulateUser,
} from '../../utils/types';
import styles from './DutyTable.module.css';
import { observer } from 'mobx-react';
import {getTextColor} from '../../utils/getTextColor';
import AssignSectionShift from './AssignSectionShift/AssignSectionShift';
import { getTeamSlots } from '../../services/apiService';
// import managers from '../../utils/managers000.json';
// import coordinators from '../../utils/coordinators.json';
import axios from 'axios';
import { useUsersStore } from '../../state/UsersStore';
import handleGenerateDutiesExcel from '../../utils/excelDuties';

const typeColors: Record<string, string> = {
  'web': '#ffe699',
  'סוג 1': '#bfbfbf',
  'סוג 2': '#ccccff',
  'סוג 3': '#99ccff',
  'סוג 4': '#ccff99',
  'סוג 5': '#ff9999',
  'סוג 6': '#f8cbad',
  'סוג 7': '#ddebf7',
};
const DutyTable = observer(() => {
  const appState = useAppState();
  const usersStore = useUsersStore();
  const days = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
  const [sectionSlots, setsectionSlots] = useState<PopulateSlot[]>([]);
  const [dutySlots, setDutySlots] = useState<any[]>([]);
  const [managers, setmanagers] = useState<any[]>([]);
  const [coordinators, setCoordinators] = useState<any[]>([]);

  const [searchTerm, setSearchTerm] = useState('');
  const [sectionShifts, setsectionShifts] = useState<Shift[]>([]);
  const [openPopoverKey, setOpenPopoverKey] = useState<string | null>(null);
  const departmentsEnabled = appState.getCentralDepartments;

  const handleSave = async (slot: Slot, update: boolean) => {
    if (update && slot._id) {
      await appState.updateSlot(slot, slot._id.toString());
    } else {
      const newSlot = await appState.createSlot(slot);
      setsectionSlots((prevState: PopulateSlot[]) => [
        ...prevState,
        { ...newSlot, date: new Date(newSlot.date).toISOString() },
      ]);
    }
    setOpenPopoverKey(null);
  };

  const getDisponibleUsers = (type: string): any[] => {
    // console.log(coordinators);
    // console.log(managers);
    switch (type) {
      case 'תורנות בוקר':
      case 'תורנות ערב':
        return coordinators?.map((item: any) => {
          const newItem = { ...item };
          newItem.username = newItem.samaccountname;
          newItem.name = newItem.displayname;
          delete newItem.samaccountname;
          delete newItem.displayname;
          return newItem;
        });
      case 'תורנות לילה':
        return managers?.map((item: any) => {
          const newItem = { ...item };
          newItem.username = newItem.samaccountname;
          newItem.name = newItem.displayname;
          delete newItem.samaccountname;
          delete newItem.displayname;
          return newItem;
        });
      case 'תורנות כללית':
        return usersStore.getSupportOfSection;
      case 'תורנות שדה':
        return usersStore.getOperatorsOfSection;
      default:
        return [];
    }
  };

  const isAllowedToOpen = (type: string, slot?: PopulateSlot) => {
    switch (type) {
      case 'אחראי בוקר':
      case 'אחראי ערב':
        if (
          appState.userInfo?.role === 'departmentHead' ||
          appState.userInfo?.role === 'departmentLead' ||
          appState.userInfo?.role === 'admin'
        ) {
          return true;
        } else return false;

      case 'אחראי לילה':
        if (
          appState.userInfo?.role === 'departmentHead' ||
          appState.userInfo?.role === 'departmentLead' ||
          appState.userInfo?.role === 'admin'
        ) {
          return true;
        } else return false;
      case 'אחראי קשר':
        if (
          appState.userInfo?.role === 'departmentHead' ||
          appState.userInfo?.role === 'departmentLead' ||
          appState.userInfo?.role === 'teamLead' ||
          appState.userInfo?.role === 'admin'
        ) {
          return true;
          // } else if (
          //   slot !== undefined &&
          //   slot.departmentResponsible &&
          //   appState.userInfo
          // ) {
          //   const usersId = slot.departmentResponsible?.users;
          //   return usersId.includes(appState.userInfo?._id);
        } else return false;
      case 'אחראי':
        if (
          appState.userInfo?.isMonitor ||
          appState.userInfo?.role === 'admin'
        ) {
          return true;
        } else return false;
      default:
        return [];
    }
  };

  useEffect(() => {
    if (appState.userInfo?.section) {
      usersStore.getSectionManagers(appState.userInfo?.section);
    }
  }, []);

  useEffect(() => {
    const fetchsectionShifts = async () => {
      const shifts = await getShiftssection();
      setsectionShifts(shifts);
    };
    fetchsectionShifts();
  }, []);

  useEffect(() => {
    if (sectionShifts.length > 0) {
      const fetchsectionSlots = async () => {
        const response = await getTeamSlots({
          startDate: appState.dateRange[0],
          endDate: appState.dateRange[appState.dateRange.length - 1],
          includeShiftTypes: sectionShifts.map((s) => s.title),
          includeUsernames: undefined,
        });

        setsectionSlots(response);
      };
      fetchsectionSlots();
    }
  }, [appState.teamSlots, sectionShifts, appState.dateRange]);

  useEffect(() => {
    const fetchDutySlots = async () => {
      const response = await getPlanning(
        appState.dateRange[0],
        appState.dateRange[appState.dateRange.length - 1],
      );
      setDutySlots(response);
    };
    fetchDutySlots();
  }, [appState.teamSlots, appState.dateRange]);

  const grouped = dutySlots?.reduce((acc, r) => {
    if (!acc[r._id.department]) acc[r._id.department] = [];
    acc[r._id.department].push(r);
    return acc;
  }, {});
  for (const department in grouped) {
    grouped[department].sort((a, b) => { 
      return a._id.type?.localeCompare(b._id.type)});
  }
  const updateDateRange = (weekAhead: boolean) => {
    const newDate = new Date(appState.selectedDate);
    newDate.setDate(weekAhead ? newDate.getDate() + 7 : newDate.getDate() - 7);
    appState.setSelectedDate(
      eachDayOfInterval({
        start: startOfWeek(newDate),
        end: endOfWeek(newDate),
      }),
    );
  };

  useEffect(() => {
    appState.dateRange = eachDayOfInterval({
      start: startOfWeek(appState.selectedDate),
      end: endOfWeek(appState.selectedDate),
    });
  }, [appState.selectedDate]);

  useEffect(() => {
    const fetchmanagersIran = async () => {
      const response = await axios.post(
        `${process.env.REACT_APP_SERVER}/get-directory-members`,
        {
          team: 'managers',
        },
      );
      console.log(response);

      if (response.status === 200 && Array.isArray(response.data)) {
        setmanagers(response.data);
      }
    };
    fetchmanagersIran();
  }, []);

  useEffect(() => {
    const fetchIranSpecialist = async () => {
      const response = await axios.post(
        `${process.env.REACT_APP_SERVER}/get-directory-members`,
        {
          team: 'coordinators',
        },
      );
      console.log(response);
      if (response.status === 200 && Array.isArray(response.data)) {
        setCoordinators(response.data);
      }
    };
    fetchIranSpecialist();
  }, []);

  // generate unique key
  const getPopoverKey = (shiftId: string, date: Date) => {
    return `${shiftId}-${date.toISOString()}`;
  };

  return (
    <div className={styles['page-wrapper']}>
      <div className={styles.toolbar}>
        <Button
          type="primary"
          icon={<DownloadOutlined />}
          onClick={() =>
            handleGenerateDutiesExcel(
              appState,
              sectionShifts,
              sectionSlots,
              dutySlots,
            )
          }
        >
          הורדה לאקסל
        </Button>
      </div>
      <div className={styles['table-container']}>
        <div
          className={styles['row-container']}
          style={{
            position: 'sticky',
            top: 0,
            zIndex: 2,
            backgroundColor: 'white',
          }}
        >
          <div className={styles['titleContainer']}>
            <ArrowRightOutlined
              style={{ marginLeft: 20, fontSize: 20, cursor: 'pointer' }}
              onClick={() => updateDateRange(false)}
            />
            <span className={styles['title']}>
              {new Date(startOfWeek(appState.selectedDate)).toLocaleDateString(
                'en-GB',
                {
                  day: '2-digit',
                  month: '2-digit',
                },
              )}{' '}
              -{' '}
              {new Date(endOfWeek(appState.selectedDate)).toLocaleDateString(
                'en-GB',
                {
                  day: '2-digit',
                  month: '2-digit',
                },
              )}
            </span>
            <ArrowLeftOutlined
              style={{ marginRight: 20, fontSize: 20, cursor: 'pointer' }}
              onClick={() => updateDateRange(true)}
            />
          </div>

          {appState.dateRange?.map((date: Date) => {
            return (
              <div className={styles['days']} key={date.toISOString()}>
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
        <div className={styles['col-container']}>
          {sectionShifts.map((shift: Shift) => {
            const isDependOnDepartment: boolean =
              shift.title === 'אחראי קשר' || shift.title === 'אחראי לילה';
            const isCoordinators: boolean =
              shift.title === 'אחראי בוקר' || shift.title === 'אחראי ערב';
            return (
              <div className={styles.gridRow} key={shift._id as string}>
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
                        <div>{shift.title.substring(0, 16) + '...'}</div>
                      </Tooltip>
                    ) : (
                      shift.title
                    )}
                    /
                  </span>
                  <span style={{ fontSize: '0.7rem' }}>
                    {shift.endTime + ' - ' + shift.startTime}
                  </span>
                </div>
                {appState.dateRange?.map((date: Date) => {
                  const slot = sectionSlots?.find((slot: PopulateSlot) => {
                    const slotDate = new Date(slot.date);
                    const slotTime = slotDate.getTime();
                    const dateTime = date.getTime();
                    return (
                      slot &&
                      slotTime === dateTime &&
                      slot.shift?._id === shift?._id
                    );
                  });
                  const isAllowed = isAllowedToOpen(shift.title, slot);
                  const popoverKey = getPopoverKey(
                    shift._id?.toString()!,
                    date,
                  );

                  return (
                    <ConfigProvider
                      theme={{
                        components: {
                          Popover: {
                            borderRadius: 40,
                            boxShadow: '0px 0px 10px rgba(0, 0, 0, 0.1)',
                          },
                        },
                      }}
                    >
                      <Popover
                        key={popoverKey}
                        forceRender={true}
                        color={'#2B2F3E'}
                        placement="right"
                        overlayInnerStyle={{ borderRadius: 20 }}
                        style={{ height: '40%', borderRadius: 20 }}
                        open={openPopoverKey === popoverKey}
                        onOpenChange={(visible) => {
                          if (isAllowed)
                            setOpenPopoverKey(visible ? popoverKey : null);
                        }}
                        content={
                          <AssignSectionShift
                            usersAvailable={getDisponibleUsers(shift.title)}
                            slot={slot}
                            isDependOnDepartment={isDependOnDepartment}
                            shift={shift}
                            date={date}
                            onSubmit={handleSave}
                            onCancel={() => {
                              setOpenPopoverKey(null);
                            }}
                            departments={departmentsEnabled}
                          />
                        }
                        trigger={'click'}
                      >
                        <div
                          className={styles['slot-container']}
                          style={{
                            backgroundColor: isCoordinators
                              ? '#ffecab'
                              : slot?.departmentResponsible?.color,
                          }}
                        >
                          {slot && (
                            <span className={styles['user-from-team']}>
                              {slot?.users?.length > 0 ? (
                                <React.Fragment>
                                  {slot?.users.map(
                                    (user: PopulateUser, index: number) => {
                                      return <div key={index}>{user.name}</div>;
                                    },
                                  )}
                                </React.Fragment>
                              ) : (
                                <div>{slot.departmentResponsible?.name}</div>
                              )}
                            </span>
                          )}
                        </div>
                      </Popover>
                    </ConfigProvider>
                  );
                })}
              </div>
            );
          })}
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {Object.keys(grouped).map((mol) => {
              const kRow = grouped[mol];
              return (
                <div key={mol}>
                  <div className={styles.departmentBar}>{mol}</div>
                  {kRow.map((ks, index) => (
                    <div key={index} className={styles.gridRow}>
                      <div className={styles['duty-box']}>
                        <div>{ks._id.team}</div>
                        <div
                          style={{
                            backgroundColor:
                              typeColors[ks._id.type] || '#ffffff',
                            minWidth: 40,
                          }}
                        >
                          {ks._id.type}
                        </div>
                      </div>
                      {appState.dateRange?.map((date: Date) => {
                        const duty = ks.dates.find((d) => {
                          const slotDate = new Date(d.date);
                          const slotTime = slotDate.getTime();
                          const dateTime = date.getTime();
                          return slotTime === dateTime;
                        });
                        return (
                          <ConfigProvider
                            key={date.toString()}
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
                            <div className={styles['slot-container']}>
                              {duty && duty?.users?.length > 0 && (
                                <>
                                  {duty?.users.map(
                                    (user: any, userIndex: number) => {
                                      return (
                                        <Popover content={user.phone}>
                                          <div key={userIndex}>
                                            {user.name}
                                          </div>
                                        </Popover>
                                      );
                                    },
                                  )}
                                </>
                              )}
                            </div>
                          </ConfigProvider>
                        );
                      })}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      </div>
  );
});

export default DutyTable;
