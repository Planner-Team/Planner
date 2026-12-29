import { useLayoutEffect, useRef, useState } from 'react';
import { Layout, Tooltip } from 'antd';
import { BsChevronLeft, BsChevronRight } from 'react-icons/bs';
import styles from './Layout.module.css';
import Sidebar from './Sidebar/Sidebar';
import { Outlet, useLocation } from 'react-router-dom';
import LeftSider from './LeftSider/LeftSider';
import AppTour from '../Tour/AppTour';
import { observer } from 'mobx-react';
import NotificationModal from '../NotificationModal/NotificationModal';
import { calendarUIStore } from '../../state/CalendarUIStore';
const { Sider, Content } = Layout;


const GlobalNotificationModal = observer(() => (
  <NotificationModal
    open={calendarUIStore.openModal}
    date={calendarUIStore.seledDateNote}
  />
));

interface AppLayoutProps {
  isDark: boolean;
  onToggleDark: (checked: boolean) => void;
}
const AppLayout = ({ isDark, onToggleDark }: AppLayoutProps) => {
  const location = useLocation();
  const [sidebarExpanded, setSidebarExpanded] = useState<boolean>(false);
  const [leftCollapsed, setLeftCollapsed] = useState<boolean>(false);

  const LEFT_SIDER_HIDDEN = [
    '/protected/tables',
    '/protected/duty',
    '/protected/users',
    '/private/adminPage',
    '/private/adminStatistics',
    '/protected/config',
  ];
  const showLeftSider = !LEFT_SIDER_HIDDEN.includes(location.pathname);

  const leftToggleLabel = leftCollapsed ? 'פתח תפריט צד' : 'סגור תפריט צד';

  const style =
    location.pathname === '/' || location.pathname === '/protected/mainpage'
      ? { overflow: 'auto' }
      : {};
  const contentRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (contentRef.current) {
      contentRef.current.scrollTo({ left: 1300, behavior: 'smooth' });
    }
  }, []);

  return (
    <Layout className={styles.background}>

      <Layout style={{ backgroundColor: 'var(--background-color)' }}>
        {showLeftSider && (
            <Sider
              className={`${styles.side} ${styles.left}`}
              data-tour="left-sider"
              collapsed={leftCollapsed}
              collapsedWidth={24}
              trigger={null}
              style={{
                backgroundColor: 'white',
                padding: leftCollapsed ? 0 : '1vw',
                overflowY: leftCollapsed ? 'hidden' : 'scroll',
                overflowX: 'hidden',
                borderRadius: leftCollapsed ? '0 14px 0 0' : '0 30px 0 0',
              }}
              width={310}
            >
              <LeftSider />

            </Sider>
          )}
        <Content
          className={styles.contentGrid}
          data-tour="main-content"
          style={{
            direction: 'rtl',
            ...style,
          }}
          ref={contentRef}
        >
          <Outlet />
        </Content>
        <Sider
          className={styles.side}
          style={{
            padding: '1vw 0.5vw ',
            overflowY: 'scroll',
            backgroundColor: 'white',

            borderRadius: '30px 0 0 0',
          }}
          width={sidebarExpanded ? 150 : 60}
        >
          <Sidebar
            isExpanded={sidebarExpanded}
            onToggleExpanded={() => setSidebarExpanded(!sidebarExpanded)}
            isDark={isDark}
            onToggleDark={onToggleDark}
          />
        </Sider>
      </Layout>
      <AppTour />
      <GlobalNotificationModal />
      {showLeftSider && (
        <Tooltip title={leftToggleLabel} placement="right" color="var(--selected)">
          <button
            type="button"
            aria-label={leftToggleLabel}
            aria-expanded={!leftCollapsed}
            className={`${styles.leftToggle} ${leftCollapsed ? styles.leftToggleCollapsed : styles.leftToggleExpanded}`}
            data-tour="left-toggle"
            onClick={() => setLeftCollapsed((v) => !v)}
          >
            {leftCollapsed ? <BsChevronRight /> : <BsChevronLeft />}
          </button>
        </Tooltip>
      )}
    </Layout>
  );
};

export default AppLayout;