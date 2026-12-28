import React, { useEffect, useState } from 'react';
import style from './AdminStatistics.module.css';
import FilterBox from '../../components/AdminStatistics/FilterBox/FilterBox';
import { observer } from 'mobx-react';
import { useAppState } from '../../state/appState';
import { DatePicker } from 'antd';
import { createPortal } from 'react-dom';
import dayjs, { Dayjs } from 'dayjs';
import {
  CalendarTwoTone,
  DownOutlined,
  LeftOutlined,
  LoadingOutlined,
  RightOutlined,
} from '@ant-design/icons';
import { endOfMonth, startOfMonth } from 'date-fns';
import SecondBox from '../../components/AdminStatistics/SecondBox/SecondBox';
import { Department, Team, User } from '../../utils/types';
import ThirdBox from '../../components/AdminStatistics/ThirdBox/ThirdBox';
import ForthBox from '../../components/AdminStatistics/ForthBox/ForthBox';
import DemographicLine from '../../components/AdminStatistics/DemographicsLine/DemographicLine';

const AdminStatistics = observer(() => {
  const appState = useAppState();

  const [date, setDate] = useState<Dayjs>(dayjs());
  const [users, setUsers] = useState<User[]>([]);
  const [selectedKeys, setSelectedKeys] = useState<
    { key: string; obj: Team | Department }[]
  >([]);
  const [openDatePicker, setOpenDatePicker] = useState<boolean>(false);

  useEffect(() => {
    appState.fetchAllDepartments();
    appState.fetchAllUsers();
  }, []);
  useEffect(() => {
    const users = appState.selectedUsers.filter((user) => {
      return selectedKeys.find((department) => {
        if ('teams' in department.obj) {
          return department.obj.teams.some((team) =>
            user.teamViewPermissions?.includes(team._id),
          );
        }
      });
    });
    setUsers(users);
  }, [appState.selectedUsers, date, selectedKeys]);

  useEffect(() => {
    const dateForFetch = date.toDate();
    appState.fetchActiveTeamSlots(true, {
      startDate: startOfMonth(dateForFetch),
      endDate: endOfMonth(dateForFetch),
      teamIds: appState?.userInfo?.teamViewPermissions,
    });

    // to use the data - use 'appState.globalAllSlots'
  }, [date]);

  const handleNextMonthClick = (): void => {
    const nextMonth = date!.add(1, 'month');
    setDate(nextMonth);
  };
  const handleBackMonthClick = (): void => {
    const nextMonth = date!.subtract(1, 'month');
    setDate(nextMonth);
  };

  return (
    <div className={style['wrap']}>
      <div className={style['datePickerClass']}>
        <div style={{ height: '18px' }}>
          <CalendarTwoTone
            id="calendar"
            style={{
              cursor: 'pointer',
              fontSize: '1.1rem',
            }}
            onClick={(e) => {
              e.stopPropagation();
              setOpenDatePicker((prev) => !prev);
            }}
          />
        </div>
        <div>
          <RightOutlined onClick={handleNextMonthClick} />
          <DatePicker
            picker="month"
            value={date}
            variant="borderless"
            suffixIcon={null}
            allowClear={false}
            inputReadOnly
            className={style['date_picker']}
            style={{
              padding: 0,
              width: '3vw',
              marginRight: '0.225vw',
              marginLeft: '0.1vw',
            }}
            size="middle"
            format={'MM/YYYY'}
            onChange={(dateFromDP: dayjs.Dayjs) => {
              if (dateFromDP !== null) {
                setDate(dateFromDP);
              }
            }}
            open={openDatePicker ? openDatePicker : undefined}
            onOpenChange={s=>setOpenDatePicker(s)}
          />
          <LeftOutlined onClick={handleBackMonthClick} />
        </div>
      </div>
      <div className={style['header']}>
        ה
        <DownOutlined style={{ marginRight: '0.3vw', color: 'blue' }} />
      </div>
      <FilterBox
        selectedKeys={selectedKeys}
        setSelectedUsers={setUsers}
        setSelectedKeys={setSelectedKeys}
      />
      {!appState.isLoading ? (
        <>
          <div className={style['header']}> </div>
          <SecondBox fatherDate={date} selectedKeys={selectedKeys} />
          <ThirdBox fatherDate={date} selectedKeys={selectedKeys} />
          <div className={style['header']}>onCall</div>
          <ForthBox fatherDate={date} selectedKeys={selectedKeys} />
          <div className={style['header']}>דמוגרפkjlkjיה</div>
          <DemographicLine
            selectedKeys={selectedKeys}
            date={date}
            selectedUsers={users}
          />
        </>
      ) : (
        <>
          {createPortal(
            <div className={style['portal-loading']}>
              {' '}
              <LoadingOutlined style={{ fontSize: '8rem', color: 'white' }} />
              <div style={{ direction: 'rtl' }}>טוען נתונים... </div>
            </div>,
            document.getElementById('loading-root') as HTMLElement,
          )}
        </>
      )}
    </div>
  );
});

export default AdminStatistics;
