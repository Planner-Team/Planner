import { useState } from 'react';
import style from './UsersScreen.module.css';
import { Team, User } from './../../../src/utils/types';
import { Button, ConfigProvider } from 'antd';
import {
  UserOutlined,
  TeamOutlined,
  EyeOutlined,
  PlusCircleOutlined,
} from '@ant-design/icons';
import UserTable from './userTable/UserTable';
import { observer } from 'mobx-react';
import { useAppState } from '../../state/appState';
import generateOnCallReport from '../../utils/onCallReport';
import SelectTeam from '../../components/LeftSideBar/SelectTeam/SelectTeam';

const UsersScreen = observer(({ isAdmin, team }) => {
  const appState = useAppState();
  const [scroll, setScroll] = useState<boolean>(false);
  const [current, setCurrent] = useState<'users' | 'teams' | 'files'>('users');
  const [showTableArchive, setShowTableArchive] = useState<boolean>(false);
  const [newUser, setNewUser] = useState<User | null>(null);
  const [editId, setEditIdID] = useState<string | null>(null);

  const handleAddUser = (type: String) => {
    let isonCall: boolean = false;
    let isManager: boolean = false;
    let newId = (
      Math.floor(Math.random() * 90000000000) + 1000000000
    ).toString();

    switch (type) {
      case 'basic':
        isonCall = false;
        isManager = false;
        break;
      case 'onCall':
        isonCall = true;
        isManager = false;
        break;
      case 'manager':
        isonCall = false;
        isManager = true;
        break;
      default:
        console.log('Invalid type');
    }

    const userExists = appState.activeTeamUsers?.some(
      (user) => user._id === newId,
    );
    if (!userExists && appState.activeTeamUsers) {
      setEditIdID(newId);
      setNewUser({
        teamViewPermissions: [],
        name: '',
        username: '',
        workId: '',
        profession: '',
        section: '',
        active: true,
        activeDates: [],
        archive: [{ state: false, team: team ?? '' }],
        role: 'readonly',
        _id: newId,
        vacationGroup: 'onceEveryThreeWeeks',
        vacationType: 'threeDays',
        vacationGroupIndex: 0,
        isonCall: isonCall,
        isManager: isManager,
      });
      setScroll(true);
    }
  };

  const report = () => {
    const currentTeam: Team | undefined = appState.myTeams?.find(
      (team) => team._id === appState.activeTeamId,
    );
    let users = appState.activeTeamUsers.filter((user: any) => {
      return user.isonCall;
    });
    let teamData = [
      {
        teamName: currentTeam?.name ?? '',
        name: appState.activeTeamId ?? '',
        users: users,
      },
    ];

    generateOnCallReport(teamData);
  };

  const getCurrentUserType = (): { isonCall: boolean; isManager: boolean } => {
    switch (current) {
      case 'users':
        return { isonCall: false, isManager: false };
      case 'teams':
        return { isonCall: true, isManager: false };
      case 'files':
        return { isonCall: false, isManager: true };
      default:
        return { isonCall: false, isManager: false };
    }
  };

  const getAddUserType = (): string => {
    switch (current) {
      case 'users':
        return 'basic';
      case 'teams':
        return 'onCall';
      case 'files':
        return 'manager';
      default:
        return 'basic';
    }
  };

  const { isonCall, isManager } = getCurrentUserType();
  const addUserType = getAddUserType();
  const showReportButton = current === 'teams';

  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: '#26bfbf',
        },
      }}
    >
      <div className={style.filterHeadrContiner}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          width: '100%'
        }}>
          <div className={style.typeButtonsContainer}>
            <Button
              type={current === 'users' ? 'primary' : 'default'}
              onClick={() => setCurrent('users')}
              icon={<UserOutlined />}
            >
              עובדים
            </Button>
            <Button
              type={current === 'teams' ? 'primary' : 'default'}
              onClick={() => setCurrent('teams')}
              icon={<TeamOutlined />}
            >
              onCall
            </Button>
            <Button
              type={current === 'files' ? 'primary' : 'default'}
              onClick={() => setCurrent('files')}
              icon={<EyeOutlined />}
            >
              מנהלים
            </Button>
          </div>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <SelectTeam />
          </div>
        </div>

        <div className={style.userTable}>
          <UserTable
            setNewUser={setNewUser}
            newUser={newUser}
            editId={editId}
            setEditIdID={setEditIdID}
            isonCall={isonCall}
            isManager={isManager}
            handleAddUser={() => handleAddUser(addUserType)}
            isAdmin={isAdmin}
            showTableArchive={showTableArchive}
            setShowTableArchive={setShowTableArchive}
            scroll={scroll}
            setScroll={setScroll}
          />
          <div className={style.divOfbuttons}>
            <Button
              className={style.buttons}
              onClick={() => setShowTableArchive(true)}
            >
              ארכיון
            </Button>

            <Button
              type="primary"
              className={style.buttons}
              onClick={() => handleAddUser(addUserType)}
            >
              הוספת משתמשים
              <PlusCircleOutlined style={{ fontSize: '15px' }} />
            </Button>
            {showReportButton && (
              <Button type="primary" className={style.buttons} onClick={report}>
                דו"ח onCall
              </Button>
            )}
          </div>
        </div>
      </div>
    </ConfigProvider>
  );
});

export default UsersScreen;