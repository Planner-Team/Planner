import { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import ShiftBoard from './shiftBoard/ShiftBoard';
import styles from './AssignPage.module.css';
import { format, addDays, startOfWeek, eachDayOfInterval } from 'date-fns';
import { observer } from 'mobx-react';
import { runInAction } from 'mobx';
import { useAppState } from './../../state/appState';
import { Button, Slider, Modal } from 'antd';
import TaskModal from '../TeamPlan/TaskModal/TaskModal';
import VacationIcon from '../../media/icons/vacation.svg';
import ChoresIcon from '../../media/icons/chores.svg';
import ShiftIcon from '../../media/icons/michmarot.svg';
import { useLocation, useNavigate } from 'react-router-dom';
import { PopulateShift, PopulateSlot } from '../../utils/types';
import { setAssignView } from '../../utils/viewStorage';
import NewDisplayUsers from '../../components/NewDisplayUsers/NewDisplayUsers';

export interface UsersInChores {
  startTime: any;
  endTime: any;
  usersId: string[];
  date: string;
  title: string;
}

interface Props {
  type: 'shift' | 'chore' | 'absence' | 'shibutzByUsers';
  taskAssign?: boolean;
}

const WEEKDAYS = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
];

const AssignPage = observer((props: Props) => {
  const appState = useAppState();
  const navigate = useNavigate();
  const location = useLocation();
  const [activeView, setActiveView] = useState<'shift' | 'users'>('shift');
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollPercent, setScrollPercent] = useState<number>(0);

  // Access flags
  const isHighlevelUser = ['admin', 'departmentLead', 'departmentHead', 'readonlyLead', 'teamLead'].includes(appState.userInfo?.role || '');
  const isTaskAssignerRole = appState.userInfo?.role === 'taskAssigner';
  const hasTaskAssignPermission = appState.userInfo?.role === 'readonly' && appState.activeTeamPermitTaskAssign;
  const canAccessAllTypes = isHighlevelUser;
  const canAccessShifts = canAccessAllTypes;
  const canAccessChores = canAccessAllTypes || isTaskAssignerRole || hasTaskAssignPermission;
  const canAccessAbsences = canAccessAllTypes;
  const isProtectedPath = canAccessAllTypes;
  const showShiftBoard = canAccessAllTypes || isTaskAssignerRole || hasTaskAssignPermission;

  // Set display type to 'week' and date range to 14 days from Sunday of selected date
  useEffect(() => {
    appState.setDisplayType('week');
    return () => {
      appState.setDisplayType('week');
    };
  }, []);

  useEffect(() => {
    const selected = appState.selectedDate;
    if (!selected) return;
    const startDate = startOfWeek(new Date(selected), { weekStartsOn: 0 });
    const endDate = addDays(startDate, 13); // 14 days inclusive
    runInAction(() => {
      // Update dateRange (used by the board) AND the store's filtering range
      appState.dateRange = eachDayOfInterval({ start: startDate, end: endDate });
      appState.filterStartDate = startDate;
      appState.filterEndDate = endDate;
    });
    // The store's reaction will automatically call fetchActiveTeamSlots()
  }, [appState.selectedDate]);

  const enrichedSlots = useMemo(() => {
    const { teamSlots, activeTeamShifts: shifts, dateRange, myTeams } = appState;
    const enrichedSlotList: PopulateSlot[] = [...(teamSlots || [])];

    // Build a mapping from weekday → array of dates in the range
    const datesByWeekday = new Map<string, Date[]>();
    for (const date of dateRange ?? []) {
      const weekday = WEEKDAYS[date.getDay()];
      if (!datesByWeekday.has(weekday)) {
        datesByWeekday.set(weekday, []);
      }
      datesByWeekday.get(weekday)!.push(date);
    }

    for (const shift of shifts) {
      if (!shift.isActive || shift.archives || shift.nonRecurring) continue;

      for (const day of shift.daysOfWeek) {
        const dates = datesByWeekday.get(day);
        if (!dates) continue;

        for (const date of dates) {
          // Check if a slot already exists for this shift + specific date
          const exists = enrichedSlotList.some(
            slot =>
              slot.shift?._id === shift._id &&
              slot.date.getTime() === date.getTime()
          );

          if (!exists) {
            const { team, ...rest } = shift;
            const newShift: PopulateShift = {
              team: myTeams.filter(t => shift.team.includes(t._id)),
              ...rest,
            };
            enrichedSlotList.push({
              shift: newShift,
              users: [],
              date,
              teamLeadNote: '',
            });
          }
        }
      }
    }

    return enrichedSlotList
      .filter(slot => !slot.shift?.archives)
      .sort((a, b) => (a.shift?.prioritization || 0) - (b.shift?.prioritization || 0));
  }, [appState.teamSlots, appState.activeTeamShifts, appState.dateRange, appState.myTeams]);

  useEffect(() => {
    const isUsersView = location.pathname?.includes('shibutzByUsers') ?? false;
    setActiveView(isUsersView ? 'users' : 'shift');

    setAssignView(isUsersView ? 'users' : 'shift');
  }, [location.pathname]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    setScrollPercent(0); // or set to any default
  }, [enrichedSlots]); // re-run when data changes


  const [isDraggingSlider, setIsDraggingSlider] = useState(false);
  const handleShibutzScrollReport = useCallback(
    (percent: number) => {
      if (!isDraggingSlider) setScrollPercent(percent);
    },
    [isDraggingSlider],
  );


  const [selectedSlot, setSelectedSlot] = useState<PopulateSlot | null>(null);
  const handleSelectSlot = useCallback((slot: PopulateSlot) => {
    setSelectedSlot(slot);
  }, []);
  const handleCloseSlotModal = useCallback(() => setSelectedSlot(null), []);

  const handleContainerScroll = () => {
    const el = containerRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll > 0) {
      requestAnimationFrame(() => {
        // el.scrollLeft is negative in RTL; use -el.scrollLeft
        const percent = (-el.scrollLeft / maxScroll) * 100;
        setScrollPercent(percent);
      });
    } else {
      setScrollPercent(0);
    }
  };

  const handleSliderChange = (value: number) => {
    const clamped = Math.min(100, Math.max(0, value));
    setScrollPercent(clamped);
    setIsDraggingSlider(true);

    if (activeView === 'users') {
      return;
    }

    const el = containerRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    el.scrollLeft = -(clamped / 100) * maxScroll;
  };

  const handleViewChange = (view: 'shift' | 'users') => {
    if (view === 'shift') {
      navigate(isProtectedPath ? '/protected/shifts' : '/taskAssigner/chores');
    } else {
      navigate(isProtectedPath ? '/protected/shibutzByUsers' : '/taskAssigner/shibutzByUsers');
    }
  };

  const handleTypeChange = (type: 'shift' | 'chore' | 'absence') => {
    if (type === 'shift' && canAccessShifts) {
      navigate('/protected/shifts');
    } else if (type === 'chore' && canAccessChores) {
      navigate('/taskAssigner/chores');
    } else if (type === 'absence' && canAccessAbsences) {
      navigate('/protected/absence');
    }
  };

  const isChoresPage = location.pathname?.includes('protected/shifts') ||
    location.pathname?.includes('taskAssigner/chores') ||
    location.pathname?.includes('protected/absence');

  const isToggleDisabled = hasTaskAssignPermission || props.taskAssign
    ? false
    : appState.userInfo?.role === 'readonly';

  const displayType = activeView === 'shift' && showShiftBoard
    ? (isProtectedPath ? props.type : 'chore') as 'shift' | 'chore' | 'absence'
    : undefined;

  const showTypeButtons = isHighlevelUser || isTaskAssignerRole || hasTaskAssignPermission;

  return (
    <div
      className={`${styles['container']}${activeView === 'users' ? ` ${styles['containerUsers']}` : ''}`}
    >
      <div className={styles['topBar']}>
        <div className={styles['viewToggleContainer']} data-tour="assign-view-toggle">
          <span className={styles['viewLabel']}>תצוגה:</span>

          <Button
            className={`${styles['viewButton']} ${activeView === 'shift' ? styles['viewButtonActive'] : ''}`}
            onClick={() => handleViewChange('shift')}
            disabled={isToggleDisabled}
            data-tour="assign-view-shifts"
          >
            שיבוץ לפי משמרות
          </Button>

          <Button
            className={`${styles['viewButton']} ${activeView === 'users' ? styles['viewButtonActive'] : ''}`}
            onClick={() => handleViewChange('users')}
            disabled={isToggleDisabled}
            data-tour="assign-view-users"
          >
            שיבוץ לפי עובדים
          </Button>
        </div>
        <div className={styles['sliderCenter']} data-tour="assign-slider">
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
        {activeView === 'shift' && isChoresPage && showTypeButtons && (
          <div className={styles['typeButtons']} data-tour="assign-type-buttons">
            <Button
              className={`${styles['typeButton']} ${props.type === 'shift' ? styles['typeButtonActive'] : ''}`}
              onClick={() => handleTypeChange('shift')}
              disabled={!canAccessShifts}
              icon={<img src={ShiftIcon} alt="oops" />}
              data-tour="assign-type-shift"
            >
              משמרות
            </Button>

            <Button
              className={`${styles['typeButton']} ${props.type === 'chore' ? styles['typeButtonActive'] : ''}`}
              onClick={() => handleTypeChange('chore')}
              disabled={!canAccessChores}
              icon={<img src={ChoresIcon} alt="oops" />}
              data-tour="assign-type-chore"
            >
              מטלות
            </Button>

            <Button
              className={`${styles['typeButton']} ${props.type === 'absence' ? styles['typeButtonActive'] : ''}`}
              onClick={() => handleTypeChange('absence')}
              disabled={!canAccessAbsences}
              icon={<img src={VacationIcon} alt="oops" />}
              data-tour="assign-type-absence"
            >
              חופשים
            </Button>
          </div>
        )}
      </div>

      <div
        ref={containerRef}
        onScroll={handleContainerScroll}
        className={styles['boardContainer']}
        data-tour="assign-board"
      >
        {displayType && (
          <ShiftBoard
            type={displayType}
            slots={enrichedSlots}
          />
        )}

        {activeView === 'users' && (
          <NewDisplayUsers
            fromShibutz={true}
            taskAssign={props.taskAssign}
            handleSelectEvent={handleSelectSlot}
            scrollPercent={scrollPercent}
            onScrollPosition={handleShibutzScrollReport}
          />
        )}
      </div>

      {selectedSlot && (
        <Modal
          width="25%"
          height="50%"
          open={selectedSlot !== null}
          footer={null}
          closable={false}
          onCancel={handleCloseSlotModal}
        >
          <TaskModal
            slotTask={appState.slotTaskCache[selectedSlot._id ?? ''] ?? null}
            slot={selectedSlot}
            userInfo={appState.userInfo}
            handleCloseModal={handleCloseSlotModal}
            typeOfShift={selectedSlot.shift?.type ?? 'shift'}
          />
        </Modal>
      )}
    </div>
  );
});

export default AssignPage;