import DatePicker from '../../LeftSideBar/DatePicker/DatePicker';
import SelectTeam from '../../LeftSideBar/SelectTeam/SelectTeam';
import ShiftsSelection from '../../LeftSideBar/ShiftsSelection/ShiftsSelection';
import DisplayPermission from '../../DisplayPermission/DisplayPermission';
import TaskAssignPermission from '../../TaskAssignPermission/TaskAssignPermission';
import styles from './LeftSider.module.css';
import { useLocation } from 'react-router-dom';
import OperationalCheckbox from '../../../pages/DayScreen/OperationalCheckbox/OperationalCheckbox';
import TeamSelect from '../../../pages/DayScreen/TeamSelect/TeamSelect';
import FirstTab from '../../../pages/DayScreen/FirstTab/FirstTab';
import SecondTab from '../../../pages/DayScreen/SecondTab/SecondTab';
import { observer } from 'mobx-react';
import { useAppState } from '../../../state/appState';
import { useEffect } from 'react';
import ActiveUsers from '../../LeftSideBar/ActiveUsers/ActiveUsers';
import ShiftsStorage from '../../../pages/AssignPage/ShiftsStorage/ShiftsStorage';
import AllShiftsLists from './AllShiftsLists/AllShiftsLists';
import UserStats from '../../LeftSideBar/UserStats/UserStats';
import VacationFormButton from '../../VacationForm/VacationFormButton';

const ASSIGNMENT_ROUTES = [
  '/protected/shifts',
  '/taskAssigner/chores',
  '/protected/absence',
  '/protected/shibutzByUsers',
  '/taskAssigner/shibutzByUsers',
];

const work_ADMIN_ROLES = ['admin', 'departmentLead', 'departmentHead'];
const HIGH_level_ROLES = [...work_ADMIN_ROLES, 'teamLead', 'readonlyLead'];

const isworkAdmin = (role?: string) => work_ADMIN_ROLES.includes(role ?? '');
const isHighlevel = (role?: string) => HIGH_level_ROLES.includes(role ?? '');
const isAssignmentRoute = (path: string) => ASSIGNMENT_ROUTES.includes(path);

type StorageType = 'shift' | 'chore' | 'absence';

const StorageBlock = observer(({ appState, type }: { appState: any; type: StorageType }) => {
  const usersInAbsence =
    appState.usersInAbsence && appState.usersInAbsence.length > 0
      ? appState.usersInAbsence
      : [];

  const shifts =
    type === 'shift'
      ? appState.activeTeamShifts.filter((s: any) => s.nonRecurring === true)
      : type === 'chore'
        ? appState.activeTeamChores
        : appState.activeTeamAbsences;

  return <ShiftsStorage type={type} usersInAbsence={usersInAbsence} shifts={shifts} />;
});

const ShiftsListsBlock = () => {
  const location = useLocation();
  if (location.pathname === '/protected/shibutzByUsers') return <AllShiftsLists />;
  if (location.pathname === '/taskAssigner/shibutzByUsers') return <AllShiftsLists onlyChores />;
  return null;
};

const AssignmentContent = observer(() => {
  const appState = useAppState();
  const location = useLocation();

  const isHighlevelUser = isHighlevel(appState.userInfo?.role);
  const isReadonlyUser = appState.userInfo?.role === 'readonly';
  const isTaskAssignerRole = appState.userInfo?.role === 'taskAssigner';
  const hasTaskAssignPermission = isReadonlyUser && appState.activeTeamPermitTaskAssign;

  const isOnAssignmentPage = isAssignmentRoute(location.pathname);
  const isMainPage = location.pathname === '/';
  const isShibutzByUsersPage =
    location.pathname === '/protected/shibutzByUsers' ||
    location.pathname === '/taskAssigner/shibutzByUsers';

  const isShiftsPage = location.pathname === '/protected/shifts';
  const isChoresPage = location.pathname === '/taskAssigner/chores';
  const isAbsencePage = location.pathname === '/protected/absence';

  const canAccessShifts = isHighlevelUser;
  const canAccessChores = isHighlevelUser || isTaskAssignerRole || hasTaskAssignPermission;
  const canAccessAbsences = isHighlevelUser;

  const canAccessCurrentShiftsStorage =
    (isShiftsPage && canAccessShifts) ||
    (isChoresPage && canAccessChores) ||
    (isAbsencePage && canAccessAbsences);

  const hasShiftsToAssign =
    isShiftsPage &&
    (appState.activeTeamShifts?.some(
      (shift) => !shift.archives && shift.isActive && shift.nonRecurring === true,
    ) ?? false);

  const hasChoresToAssign =
    isChoresPage &&
    (appState.activeTeamChores?.some(
      (shift) => !shift.archives && shift.isActive,
    ) ?? false);

  const hasAbsencesToAssign =
    isAbsencePage &&
    (appState.activeTeamAbsences?.some(
      (shift) => !shift.archives && shift.isActive,
    ) ?? false);

  const hasAssignableContent = hasShiftsToAssign || hasChoresToAssign || hasAbsencesToAssign;

  const components = {
    selectTeam: !(isMainPage && isHighlevelUser),
    datePicker: true,
    teamControls: isMainPage && isHighlevelUser,
    shiftsStorage: canAccessCurrentShiftsStorage,
    allShiftsLists: isShibutzByUsersPage,
    shiftsSelection:
      (isMainPage && !isHighlevelUser) ||
      (location.pathname === '/protected/mainpage' && isHighlevelUser),
    statistics: location.pathname === '/protected/Statistics',
    activeUsers: !isShibutzByUsersPage,
    userStats: isReadonlyUser && !isOnAssignmentPage,
    vacationButton: location.pathname === '/protected/mainpage' || isMainPage,
  };

  const showTaskAssignPermission =
    isHighlevelUser && (isShiftsPage || isChoresPage || isShibutzByUsersPage);
  const showDisplayPermission =
    isHighlevelUser && (isShiftsPage || isChoresPage || isAbsencePage || isShibutzByUsersPage);

  const visibleCount = Object.values(components).filter(Boolean).length;

  const getGap = () => {
    if (visibleCount <= 4) return '1.2vh';
    if (visibleCount <= 6) return '0.9vh';
    if (visibleCount <= 8) return '0.7vh';
    if (visibleCount <= 10) return '0.5vh';
    return '0.4vh';
  };

  return (
    <div
      className={`${styles.leftSider} ${isReadonlyUser ? styles.readonlyLayout : ''
        } ${isOnAssignmentPage ? styles.assignmentMode : ''}`}
    >
      <div className={styles.componentsWrapper} style={{ gap: getGap() }}>
        {components.selectTeam && (
          <div className={styles.component}><SelectTeam /></div>
        )}

        {components.datePicker && (
          <div className={styles.component}><DatePicker /></div>
        )}

        {components.teamControls && (
          <div className={styles.component}>
            <TeamSelect />
            <OperationalCheckbox />
            <div className={styles.tabs}>
              <FirstTab />
              <SecondTab />
            </div>
          </div>
        )}

        {components.shiftsStorage && (
          <div
            className={`${styles.component} ${styles.componentFlex} ${!hasAssignableContent ? styles.storageEmpty : ''
              }`}
            data-tour="shifts-storage"
          >
            {isShiftsPage && <StorageBlock appState={appState} type="shift" />}
            {isChoresPage && <StorageBlock appState={appState} type="chore" />}
            {isAbsencePage && <StorageBlock appState={appState} type="absence" />}
          </div>
        )}

        {components.allShiftsLists && (
          <div className={`${styles.component} ${styles.componentFlex}`}>
            <ShiftsListsBlock />
          </div>
        )}

        {components.shiftsSelection && (
          <div className={styles.component}><ShiftsSelection /></div>
        )}

        {components.activeUsers && (
          <div
            className={`${styles.component} ${styles.componentFlex}`}
            style={hasAssignableContent ? { flex: 2 } : { flex: '0 1 auto' }}
          >
            <ActiveUsers />
          </div>
        )}

        {components.userStats && (
          <div className={styles.component}>
            <UserStats key={appState.userInfo?._id} userId={appState.userInfo!._id} />
          </div>
        )}

        {components.vacationButton && (
          <div className={styles.component}><VacationFormButton /></div>
        )}

        <div className={styles.spacer} />

        {showTaskAssignPermission && (
          <div className={styles.component}>
            <div className={styles.taskAssignWrapper}><TaskAssignPermission /></div>
          </div>
        )}

        {showDisplayPermission && (
          <div className={styles.component}><DisplayPermission /></div>
        )}
      </div>

      <div className={styles.footerSignature}>צוות פיתוח</div>
    </div>
  );
});


const LegacyContent = observer(() => {
  const appState = useAppState();
  const location = useLocation();
  const path = location.pathname;
  const role = appState.userInfo?.role;
  const isRootAdmin = isworkAdmin(role);

  return (
    <div className={styles.leftSider}>
      <>
        {!(path === '/' && isRootAdmin) && <SelectTeam />}

        <DatePicker />

        {path === '/' && isRootAdmin && (
          <>
            <TeamSelect />
            <OperationalCheckbox />
            <div className={styles.tabs} data-tour="main-tabs">
              <FirstTab />
              <SecondTab />
            </div>
          </>
        )}

        {(path === '/protected/shifts' || path === '/protected/shibutzByUsers') && (
          <DisplayPermission />
        )}

        {path === '/protected/shifts' && <StorageBlock appState={appState} type="shift" />}

        {(path === '/taskAssigner/chores' || path === '/protected/shibutzByUsers') && (
          <TaskAssignPermission />
        )}

        {path === '/taskAssigner/chores' && <StorageBlock appState={appState} type="chore" />}
        {path === '/protected/absence' && <StorageBlock appState={appState} type="absence" />}

        <ShiftsListsBlock />

        {(path === '/' && !isRootAdmin && <ShiftsSelection />) ||
          (path === '/protected/mainpage' && isRootAdmin && <ShiftsSelection />)}


        {!((path === '/' || path === '/protected/shibutzByUsers') && isRootAdmin) &&
          path !== '/taskAssigner/shibutzByUsers' &&
          role !== 'readonly' && <ActiveUsers />}

        {role === 'readonly' && (
          <UserStats key={appState.userInfo?._id} userId={appState.userInfo!._id} />
        )}

        {(path === '/protected/mainpage' || path === '/') && <VacationFormButton />}

        <div className={styles.footerSignature}>צוות פיתוח</div>
      </>
    </div>
  );
});

interface LeftSiderProps {
  collapsed?: boolean;
  onCollapse?: (collapsed: boolean) => void;
}

const LeftSider = observer((_props: LeftSiderProps) => {
  const appState = useAppState();
  const location = useLocation();

  useEffect(() => {
    appState.updateSelectedTeams(appState.myTeams?.map((team) => team?.name));
  }, [appState.myTeams]);

  return isAssignmentRoute(location.pathname) ? <AssignmentContent /> : <LegacyContent />;
});

export default LeftSider;