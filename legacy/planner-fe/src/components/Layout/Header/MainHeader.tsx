import { FunctionComponent, useState } from 'react';
import { Button, Modal, Tooltip } from 'antd';
import { useNavigate, useLocation } from 'react-router-dom';
import styles from './MainHeader.module.css';
import { Header } from 'antd/es/layout/layout';
import SortByButton from '../../SortByButton/SortByButton';
import LogoCard from './LogoCard/LogoCard';
import { useAppState } from '../../../state/appState';
import {
  AndroidOutlined,
  TableOutlined,
  AlertOutlined,
  AppstoreAddOutlined,
  LineChartOutlined,
  PhoneOutlined,
} from '@ant-design/icons';
import TimeLineTable from '../../../components/TimeLineTable/TimeLineTable';
import Photo from '../../../utils/Photo';
import { hebrewMonths } from '../../../utils/hebrewMonths';
import { endOfWeek, startOfWeek } from 'date-fns';

const MainHeader: FunctionComponent<any> = ({
  displayType,
  setDisplayType,
}) => {
  const [openTable, setOpenTable] = useState<boolean>(false);

  const navigate = useNavigate();
  const appState = useAppState();
  const location = useLocation();

  return (
    <Header
      style={{ height: '6vh', display: 'flex' }}
      className={[styles.nobackground].join(' ')}
    >
      <div className={styles['header']}>
        <div className={styles['left-header']}>
          <Photo
            big={true}
            workId={appState.userInfo?.workId}
            username={appState.userInfo?.username ?? ''}
            name={appState.userInfo?.username ?? ''}
          />

          {appState?.userInfo?.role === 'admin' && (
            <Button
              className={styles.headerBtn}
              shape="circle"
              icon={
                <Tooltip title="הגדרות אדמין">
                  <AndroidOutlined style={{ fontSize: '21px' }} />
                </Tooltip>
              }
              size="large"
              onClick={() => {
                navigate('/private/adminPage');
              }}
            />
          )}
          {/* טבלת אקסל: taskAssigner has no access to it */}
          {appState?.userInfo?.role !== 'taskAssigner' && (
            <Button
              className={styles.headerBtn}
              shape="circle"
              icon={
                <Tooltip title="טבלה">
                  <TableOutlined style={{ fontSize: '21px' }} />
                </Tooltip>
              }
              size="large"
              onClick={() => {
                setOpenTable(true);
              }}
            />
          )}
          {(appState?.userInfo?.role === 'admin' ||
            appState?.userInfo?.role === 'departmentLead' ||
            appState.userInfo?.role === 'departmentHead') && (
            <Button
              className={styles['day']}
              style={{
                color:
                  location.pathname === '/' &&
                  (appState.userInfo?.role === 'admin' ||
                    appState.userInfo?.role === 'departmentLead' ||
                    appState.userInfo?.role === 'departmentHead')
                    ? 'rgb(93, 162, 226)'
                    : '',
                border:
                  location.pathname === '/' &&
                  (appState.userInfo?.role === 'admin' ||
                    appState.userInfo?.role === 'departmentLead' ||
                    appState.userInfo?.role === 'departmentHead')
                    ? '1px solid rgb(93, 162, 226)'
                    : 'none',
                background:
                  location.pathname === '/' &&
                  (appState.userInfo?.role === 'admin' ||
                    appState.userInfo?.role === 'departmentLead' ||
                    appState.userInfo?.role === 'departmentHead')
                    ? 'white'
                    : 'none',
              }}
              shape="circle"
              icon={
                <Tooltip title="תצוגה רב צוותית">
                  <AlertOutlined style={{ fontSize: '21px' }} />
                </Tooltip>
              }
              size="large"
              onClick={() =>
                location.pathname === '/'
                  ? navigate(`/protected/mainpage`)
                  : navigate(`/`)
              }
            />
          )}
          {(appState?.userInfo?.role === 'admin' ||
            appState?.userInfo?.role === 'departmentLead' ||
            appState.userInfo?.role === 'departmentHead' ||
            appState?.userInfo?.role === 'teamLead') && (
            <Button
              className={styles['day']}
              style={{
                color:
                  location.pathname === '/protected/tables'
                    ? 'rgb(93, 162, 226)'
                    : '',
                border:
                  location.pathname === '/protected/tables'
                    ? '1px solid rgb(93, 162, 226)'
                    : 'none',
                background:
                  location.pathname === '/protected/tables' ? 'white' : 'none',
              }}
              shape="circle"
              icon={
                <Tooltip title="טבלה רב צוותית">
                  <AppstoreAddOutlined style={{ fontSize: '21px' }} />
                </Tooltip>
              }
              size="large"
              onClick={() => navigate(`/protected/tables`)}
            />
          )}
          {appState?.userInfo?.section === 'אזור ראשי' && (
            <Button
              className={styles['day']}
              style={{
                color:
                  location.pathname === '/protected/duty'
                    ? 'rgb(93, 162, 226)'
                    : '',
                border:
                  location.pathname === '/protected/duty'
                    ? '1px solid rgb(93, 162, 226)'
                    : 'none',
                background:
                  location.pathname === '/protected/duty'
                    ? 'white'
                    : 'none',
              }}
              shape="circle"
              icon={
                <Tooltip title="טבלת תורנים">
                  <PhoneOutlined style={{ fontSize: '21px' }} />
                </Tooltip>
              }
              size="large"
              onClick={() => navigate(`/protected/duty`)}
            />
          )}
          {appState?.userInfo?.role === 'admin' && (
            <Button
              className={styles['day']}
              style={{
                color:
                  location.pathname === '/private/adminStatistics'
                    ? 'rgb(93, 162, 226)'
                    : '',
                border:
                  location.pathname === '/private/adminStatistics'
                    ? '1px solid rgb(93, 162, 226)'
                    : 'none',
                background:
                  location.pathname === '/private/adminStatistics'
                    ? 'white'
                    : 'none',
              }}
              shape="circle"
              icon={
                <Tooltip title="סטטיסטיקת על">
                  <LineChartOutlined style={{ fontSize: '21px' }} />
                </Tooltip>
              }
              size="large"
              onClick={() => navigate(`/private/adminStatistics`)}
            />
          )}
          <Modal
            onCancel={() => {
              setOpenTable(false);
            }}
            closeIcon={null}
            footer={null}
            width="100%"
            open={openTable}
            destroyOnClose
            style={{ direction: 'rtl' }}
          >
            <TimeLineTable />
          </Modal>
          {(location.pathname === '/protected/Statistics' ||
            (location.pathname === '/' &&
              !(
                appState.userInfo?.role === 'admin' ||
                appState.userInfo?.role === 'departmentLead' ||
                appState.userInfo?.role === 'departmentHead'
              )) ||
            (location.pathname === '/protected/mainpage' &&
              (appState.userInfo?.role === 'admin' ||
                appState.userInfo?.role === 'departmentLead' ||
                appState.userInfo?.role === 'departmentHead'))) && (
            <SortByButton
              displayType={displayType}
              setDisplayType={setDisplayType}
            />
          )}
          {location.pathname === '/protected/Statistics' &&
            (displayType === 'day' ? (
              <div className={styles['titleContainer']}>
                <span className={styles['title']}>
                  סיכום יומי -{' '}
                  {new Date(appState.selectedDate).toLocaleDateString('en-GB')}
                </span>
              </div>
            ) : displayType === 'week' ? (
              <div className={styles['titleContainer']}>
                <span className={styles['title']}>
                  סיכום שבועי -{' '}
                  {new Date(
                    startOfWeek(appState.selectedDate),
                  ).toLocaleDateString('en-GB', {
                    day: '2-digit',
                    month: '2-digit',
                  })}{' '}
                  -{' '}
                  {new Date(
                    endOfWeek(appState.selectedDate),
                  ).toLocaleDateString('en-GB', {
                    day: '2-digit',
                    month: '2-digit',
                  })}
                </span>
              </div>
            ) : displayType === 'month' ? (
              <div className={styles['titleContainer']}>
                <span className={styles['title']}>
                  סיכום חודש{' '}
                  {hebrewMonths[new Date(appState.selectedDate).getMonth()]}
                </span>
              </div>
            ) : null)}
        </div>
        <LogoCard />
      </div>
    </Header>
  );
};
export default MainHeader;
