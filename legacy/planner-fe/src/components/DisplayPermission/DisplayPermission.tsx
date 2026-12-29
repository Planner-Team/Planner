import { FunctionComponent, useEffect, useState, useRef } from 'react';
import { ConfigProvider, Calendar, Switch } from 'antd';
import { EyeOutlined, EyeInvisibleOutlined, LeftOutlined, RightOutlined } from '@ant-design/icons';
import { useAppState } from '../../state/appState';
import { observer } from 'mobx-react';
import dayjs, { Dayjs } from 'dayjs';
import style from './DisplayPermission.module.css';

const DisplayPermission: FunctionComponent = observer(() => {
  const appState = useAppState();
  const [showLock, setShowLock] = useState(false);
  const [currentDate, setCurrentDate] = useState(dayjs(appState.displayPermission?.date));
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const today = new Date();
    if (
      appState.activeTeamId &&
      appState.displayPermission?.date &&
      appState.displayPermission?.active !== true
    ) {
      if (
        new Date(appState.displayPermission?.date) > today ||
        new Date(appState.displayPermission?.date) < today
      ) {
        appState.updateTeam(
          {
            display: {
              active: appState.displayPermission?.active,
              date: today,
            },
          },
          appState.activeTeamId,
        );
      }
    }
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setShowLock(false);
      }
    };

    if (showLock) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showLock]);

  const date = appState.displayPermission?.date;
  const active = appState.displayPermission?.active;
  const onChangeCheck = (e) => {
    if (appState.activeTeamId && appState.displayPermission) {
      appState.updateTeam(
        { display: { active: e, date: appState.displayPermission.date } },
        appState.activeTeamId,
      );
      appState.displayPermission.active = e;
    }
  };

  const onChangeDate = (e: Dayjs) => {
    if (appState.activeTeamId && appState.displayPermission) {
      appState.updateTeam(
        {
          display: {
            active: appState.displayPermission.active,
            date: e.toDate(),
          },
        },
        appState.activeTeamId,
      );

      appState.displayPermission.date = e.toDate();
      setCurrentDate(e);
    }
  };

  const handleToggleLock = () => {
    setShowLock(!showLock);
  };

  const goToPrevMonth = () => {
    setCurrentDate(currentDate.subtract(1, 'month'));
  };

  const goToNextMonth = () => {
    setCurrentDate(currentDate.add(1, 'month'));
  };

  return (
    <div className={style.container} data-tour="display-permission" ref={containerRef}>
      {showLock && (
        <div className={style.dropdown}>
          <div className={style.dropdownHeader}>
            <span>הגדרת חסימה</span>
          </div>
          <div className={style.dropdownContent}>
            <div className={style.switchRow}>
              <ConfigProvider
                theme={{
                  token: {
                    colorPrimary: '#26bfbf',
                  },
                }}
              >
                <Switch
                  value={!!active}
                  checkedChildren="ON"
                  unCheckedChildren="OFF"
                  onChange={onChangeCheck}
                />
              </ConfigProvider>
            </div>
            <div className={style.calendarRow}>
              <ConfigProvider
                theme={{
                  components: {
                    Calendar: {
                      itemActiveBg: '#26bfbf',
                      colorPrimary: '#26bfbf',
                    },
                  },
                }}
              >
                <Calendar
                  fullscreen={false}
                  value={currentDate}
                  onSelect={onChangeDate}
                  headerRender={({ value, onChange }) => (
                    <div className={style.calendarHeader}>
                      <button className={style.navButton} onClick={() => onChange(value.subtract(1, 'month'))}>
                        <RightOutlined />
                      </button>
                      <span className={style.monthYear}>
                        {value.format('MM/YYYY')}
                      </span>
                      <button className={style.navButton} onClick={() => onChange(value.add(1, 'month'))}>
                        <LeftOutlined />
                      </button>
                    </div>
                  )}
                />
              </ConfigProvider>
            </div>
          </div>
        </div>
      )}
      <div
        className={style.buttonContainer}
        onClick={handleToggleLock}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            handleToggleLock();
          }
        }}
      >
        <span className={style.buttonText}>נעילת הרשאת צפייה</span>
        <span className={style.eyeButton}>
          {active ? <EyeInvisibleOutlined /> : <EyeOutlined />}
        </span>
      </div>
    </div>
  );
});

export default DisplayPermission;