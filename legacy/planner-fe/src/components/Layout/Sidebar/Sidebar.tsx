import {
  FunctionComponent,
  useState,
} from 'react';
import {
  Dropdown,
  MenuProps,
  Tooltip,
} from 'antd';
import { useLocation, useNavigate } from 'react-router-dom';
import styles from './Sidebar.module.css';
import { useAppState } from '../../../state/appState';
import { setAuthToken } from '../../../services/apiService';
import ContactUs from '../../ContactUs';
import {
  BsHouse,
  BsTable,
  BsCalendar4Week,
  BsPieChart,
  BsPersonPlus,
  BsGear,
  BsCompass,
  BsAndroid,
  BsBell,
  BsPhone,
  BsQuestionCircle,
  BsGraphUp,
  BsCaretDown,
  BsChatLeft,
  BsPlayCircle,
  BsSun,
  BsMoonStars,
} from 'react-icons/bs';
import PlannerLearning from '../../PlannerLearning/PlannerLearning';
import Photo from '../../../utils/Photo';
import { getAssignView } from '../../../utils/viewStorage';
import { getTourForPath, startTour } from '../../Tour/tourDefinitions';

interface SidebarProps {
  isExpanded: boolean;
  onToggleExpanded: () => void;
  isDark: boolean;
  onToggleDark: (checked: boolean) => void;
}

// Role lists from the /protected, /taskAssigner and /private route guards.
const PROTECTED_ROLES: string[] = [
  'teamLead',
  'admin',
  'departmentHead',
  'departmentLead',
  'readonlyLead',
];
const TASK_ASSIGNER_ROLES: string[] = [...PROTECTED_ROLES, 'taskAssigner'];

const Sidebar: FunctionComponent<SidebarProps> = ({
  isExpanded,
  onToggleExpanded,
  isDark,
  onToggleDark,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const appState = useAppState();

  const [isOpenContact, setIsOpenContact] = useState<boolean>(false);
  const [isOpenLearning, setIsOpenLearning] = useState<boolean>(false);
  const [selectedUser, setSelectedUser] = useState<string>('0');

  const role = appState?.userInfo?.role;
  const section = appState?.userInfo?.section;
  const currentPath = location.pathname;

  const shouldShowTourButton = !!getTourForPath(currentPath, role);

  const isHighlevel = ['admin', 'departmentLead', 'departmentHead'].includes(role!);

  const getShiftPath = () => {
    const isTaskAssigner = role === 'taskAssigner' || (role === 'readonly' && appState.activeTeamPermitTaskAssign);
    const work = isTaskAssigner ? '/taskAssigner' : '/protected';
    // Reopen whichever view (shift board / by users) the user used last.
    const wantsUsersView = getAssignView() === 'users';
    const suffix = isTaskAssigner
      ? wantsUsersView ? 'shibutzByUsers' : 'chores'
      : wantsUsersView ? 'shibutzByUsers' : 'shifts';
    return `${work}/${suffix}`;
  };

  // Mirror the route guards in App.tsx / ProtectedRoute so the sidebar only
  // links to pages this role can actually open.
  const canAccessPath = (path: string) => {
    if (path.startsWith('/private/')) {
      return role === 'admin';
    }
    if (path.startsWith('/taskAssigner/')) {
      return TASK_ASSIGNER_ROLES.includes(role ?? '') ||
        appState.activeTeamPermitTaskAssign === true;
    }
    if (path.startsWith('/protected/')) {
      return PROTECTED_ROLES.includes(role ?? '');
    }
    return true;
  };

  const can = {
    shifts: canAccessPath(getShiftPath()),
    table: canAccessPath('/protected/excel'),
    stats: canAccessPath('/protected/Statistics'),
    users: canAccessPath('/protected/users'),
    config: canAccessPath('/protected/config'),
    admin: canAccessPath('/private/adminPage'),
    multiTeam: isHighlevel,
    duty: section === 'אזור ראשי' && canAccessPath('/protected/duty'),
  };

  const getRoleLabel = (r: string | undefined) => ({
    readonly: 'חבר צוות',
    teamLead: 'ראש צוות',
    taskAssigner: 'משבץ מטלות',
    departmentLead: 'ראש מחלקה',
    departmentHead: 'אחראי מחלקות',
    readonlyLead: 'צופה',
  }[r ?? ''] ?? 'אדמין');

  type NavItem = {
    key: string;
    icon: JSX.Element;
    label: string;
    path?: string;
    url?: string;
    onClick?: () => void;
    show?: boolean;
  };
  const pageItems: NavItem[] = [
    { key: 'home', icon: <BsHouse />, label: 'עמוד בית', path: isHighlevel ? '/protected/mainpage' : '/' },
    { key: 'table', icon: <BsTable />, label: 'טבלת אקסל', path: '/protected/excel', show: can.table },
    { key: 'shifts', icon: <BsCalendar4Week />, label: 'שיבוץ עובדים', path: getShiftPath(), show: can.shifts },
    { key: 'stats', icon: <BsPieChart />, label: 'סטטיסטיקות', path: '/protected/Statistics', show: can.stats },
    { key: 'users', icon: <BsPersonPlus />, label: 'הוספת משתמש', path: '/protected/users', show: can.users },
    { key: 'config', icon: <BsGear />, label: 'הגדרות צוות', path: '/protected/config', show: can.config },
  ];
  const adminItems: NavItem[] = [
    { key: 'admin-settings', icon: <BsAndroid />, label: 'הגדרות אדמין', path: '/private/adminPage', show: can.admin },
    { key: 'admin-stats', icon: <BsGraphUp />, label: 'סטטיסטיקת על', path: '/private/adminStatistics', show: can.admin },
    { key: 'multi-team', icon: <BsBell />, label: 'תצוגה רב צוותית', path: '/protected/mainpage', show: can.multiTeam },
    { key: 'duty', icon: <BsPhone />, label: 'טבלת תורנים', path: '/protected/duty', show: can.duty },
  ];
  const allItems: NavItem[] = [
    ...pageItems,
    ...adminItems,
  ];

  const handleNavClick = (item: {
    key: string;
    path?: string;
    url?: string;
    onClick?: () => void;
  }) => {
    if (item.onClick) {
      item.onClick();
    } else if (item.url) {
      window.open(item.url, '_blank');
    } else if (item.path) {
      // Read the stored view at click time: the item path was built during the
      // last render, which may predate a view toggle on the assign page.
      navigate(item.key === 'shifts' ? getShiftPath() : item.path);
    }
  };

  const isActive = (item: { key: string; path?: string }) => {
    if (!item.path) return false;

    if (item.key === 'home') {
      return (
        (currentPath === '/' && !isHighlevel) ||
        (currentPath === '/protected/mainpage' && isHighlevel)
      );
    }

    if (item.key === 'shifts') {
      return (
        currentPath.startsWith(item.path) ||
        currentPath.startsWith('/protected/shibutzByUsers')
      );
    }

    return currentPath.startsWith(item.path);
  };

  const handleRoleSwitch: MenuProps['onClick'] = ({ key }) => {
    const userData = appState.allRolesUsers![Number(key)];
    if (!userData) return;

    try {
      const { user, token } = userData;
      document.cookie = `user-token=${token}; expires=Fri, 31 Dec 9999 23:59:59 GMT`;
      // Swap axios' Bearer token at the same instant — components firing
      // requests during the switch render still used the previous role's
      // token, which is how a role switch could produce 401/403 responses.
      setAuthToken(token);
      if (user.role) {
        sessionStorage.setItem('user-data', JSON.stringify({ role: user.role, id: user._id }));
      }
      appState.userInfo = user;
      setSelectedUser(key);
    } catch (err) {
      console.error(err);
    } finally {
      navigate('/');
    }
  };

  const rolesMenu: MenuProps['items'] = appState.allRolesUsers?.length
    ? [
        {
          key: 'title',
          label: (
            <span style={{ fontWeight: 'bold', color: '#000' }}>
              <BsCaretDown style={{ marginLeft: 5 }} />
              בחר סוג הרשאות
            </span>
          ),
          disabled: true,
          style: { background: 'rgb(221, 233, 248)' },
        },
        ...appState.allRolesUsers.map((u, i) => ({
          key: String(i),
          label: getRoleLabel(u.user.role),
        })),
      ]
    : [{ key: '0', label: 'לא רשום' }];

  return (
    <nav className={`${styles.nav} ${isExpanded ? styles.expanded : ''}`}>
      <div className={styles.logo} onClick={onToggleExpanded}>
        <img src='/planner-logo.png' alt='logo' className={styles.logoImg} />
        {isExpanded && <span className={styles.logoText}>Planner</span>}
      </div>

      <div className={styles.navList} data-tour="nav-list">
        {allItems.filter(item => item.show !== false).map(item => (
          <Tooltip
            key={item.key}
            title={isExpanded ? null : item.label}
            placement="right"
            color="var(--selected)"
          >
            <div
              className={`${styles.navBtn} ${isActive(item) ? styles.active : ''}`}
              onClick={() => handleNavClick(item)}
            >
              {isExpanded && <span>{item.label}</span>}
              {item.icon}
            </div>
          </Tooltip>
        ))}
      </div>

      <div className={styles.bottomSection}>
        <div className={styles.bottomItem} data-tour="dark-mode-btn">
          <Tooltip
            title={isExpanded ? null : isDark ? 'בהיר' : 'כהה'}
            placement="right"
            color="var(--selected)"
          >
            <div
              className={styles.navBtn}
              role="button"
              tabIndex={0}
              aria-label="מצב תצוגה"
              onClick={() => onToggleDark(!isDark)}
            >
              {isExpanded && <span>{isDark ? 'בהיר' : 'כהה'}</span>}
              {isDark ? <BsSun /> : <BsMoonStars />}
            </div>
          </Tooltip>
        </div>

        <div className={styles.bottomItem}>
          <Tooltip
            title={isExpanded ? null : 'צור קשר'}
            placement="right"
            color="var(--selected)"
          >
            <div
              className={styles.navBtn}
              role="button"
              tabIndex={0}
              aria-label="צור קשר"
              onClick={() => setIsOpenContact(true)}
            >
              {isExpanded && <span>צור קשר</span>}
              <BsQuestionCircle />
            </div>
          </Tooltip>
        </div>

        {shouldShowTourButton && (
          <div className={styles.bottomItem} data-tour="tour-button">
            <Tooltip
              title={isExpanded ? null : 'סיור מודרך'}
              placement="right"
              color="var(--selected)"
            >
              <div
                className={styles.navBtn}
                role="button"
                tabIndex={0}
                aria-label="סיור מודרך"
                onClick={startTour}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    startTour();
                  }
                }}
              >
                {isExpanded && <span>סיור מודרך</span>}
                <BsCompass />
              </div>
            </Tooltip>
          </div>
        )}

        <div className={styles.roleSection} data-tour="role-section">
          <Dropdown
            menu={{ items: rolesMenu, selectedKeys: [selectedUser], onClick: handleRoleSwitch }}
            placement="topLeft"
            arrow
            trigger={['click']}
          >
            <Tooltip
              title={isExpanded ? null : getRoleLabel(role)}
              placement="right"
              color="var(--selected)"
            >
              <div className={styles.navBtn}>
                {isExpanded && <span>{getRoleLabel(role)}</span>}
                {/* Logged-in user's photo (falls back to name initials when
                    no picture loads) — replaces the generic profile icon.
                    A <div> with its own class, NOT a <span>: .navBtn span
                    rules are the label animation and would hide it collapsed */}
                {appState.userInfo && (
                  <div className={styles.avatar}>
                    <Photo
                      username={appState.userInfo.username ?? ''}
                      workId={appState.userInfo.workId}
                      name={appState.userInfo.name ?? ''}
                      big={false}
                      size={32}
                    />
                  </div>
                )}
              </div>
            </Tooltip>
          </Dropdown>
        </div>
      </div>

      <ContactUs
        isOpen={isOpenContact}
        handleClose={() => setIsOpenContact(false)}
      />
      <PlannerLearning
        isOpen={isOpenLearning}
        handleClose={() => setIsOpenLearning(false)}
      />
    </nav>
  );
};

export default Sidebar;