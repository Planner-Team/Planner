import { Button, Form, Input, Popconfirm } from 'antd';
import UsersScreen from '../Users/UsersScreen';
import styles from '../../components/Layout/Header/MainHeader.module.css';
import { useAppState } from '../../state/appState';

type Props = {};

const AdminSetting = (props: Props) => {
  const appState = useAppState();
  const handleDelete = () => {
    appState.deleteTeam(appState.activeTeamId);
  };
  return (
    <>
      <div
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'column',
        }}
      >
        <div
          style={{
            width: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        ></div>
        <div
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexDirection: 'column',
            marginTop: '4vh',
            position: 'relative',
          }}
        >
          {/* <div className={styles['selectTeam']} style={{marginLeft:"2vw"}}>
            <SelectTeam />
          </div> */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <UsersScreen isAdmin={false} team={appState.activeTeamId} />
            <div
              style={{
                position: 'relative',
              }}
            >
              <div className={styles['deleteTeam']}>
                <Popconfirm
                  rootClassName={styles['deleteTeamConfirm']}
                  placement="top"
                  title={'האם אתה בטוח שאתה רוצה למחוק את הצוות?'}
                  onConfirm={handleDelete}
                  okText="כן"
                  cancelText="לא"
                >
                  <Button>מחק צוות</Button>
                </Popconfirm>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default AdminSetting;
