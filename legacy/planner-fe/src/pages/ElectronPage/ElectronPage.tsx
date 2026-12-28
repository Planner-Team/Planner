import { useEffect, useState } from 'react';
import axios from 'axios';
import ToDo from './Todo/ToDo';
import { Empty } from 'antd';
import { navigateTo } from '../../utils/navigate';
import LogoCard from './LogoCard/LogoCard';
import { useAppState } from '../../state/appState';
import { observer } from 'mobx-react';
import style from './ElectronPage.module.css';

const ElectronPage = observer(() => {
  const appstate = useAppState();
  const [name, setName] = useState<string>();
  const [token, setToken] = useState<string | null>(
    document.cookie.match(/user-token=([^;]+)/)?.pop() || null,
  );
  const [toDay, setToDay] = useState(new Date().toDateString());
  setInterval(() => {
    const newDate = new Date().toDateString();
    if (toDay !== newDate) {
      setToDay(newDate);
    }
  }, 60000);

  useEffect(() => {
    appstate.fetchOneUserElectron();
  }, [toDay]);

  useEffect(() => {
    const authenticateUser = () => {
      try {
        navigateTo(`${process.env.REACT_APP_SERVER}/users/login`);
      } catch (error) {
        console.error(error);
      }
    };
    const getRole = async () => {
      try {
        //the previous route (for domain auth) is : /users/identify
        const response =
          process.env.REACT_APP_ENV === 'dev'
            ? await axios.get(
                `${process.env.REACT_APP_SERVER}/users/identify`,
                {
                  withCredentials: true,
                },
              )
            : await axios.get('/users/verify', {
                withCredentials: true,
              });
        //previous route (for domain auth) property is: response.data.data
        return response.data.users;
      } catch (err: any) {
        console.error(err);
        navigateTo('/serverError');
      }
    };
    const fetchUserInfo = async () => {
      const role = await getRole();
      if (role) {
        setName(role[0].user.name);
        document.cookie = `user-token=${role[0].token}; expires=Fri, 31 Dec 9999 23:59:59 GMT`;
      }
    };
    const getToken = async () => {
      if (!token && process.env.REACT_APP_ENV === 'prod') {
        authenticateUser();
      } else if (process.env.REACT_APP_ENV === 'dev') {
        await fetchUserInfo();
      }
    };
    getToken();
  }, []);

  return (
    <div
      className={style.electronDiv}
      style={{
        width: '100vw',
        display: 'flex',
        flexDirection: 'column',
        justifyItems: 'center',
        margin: '0',
        padding: '0',
        overflowX: 'hidden',
        overflow: 'scroll',
        height: '100vh',
      }}
    >
      <LogoCard />
      {appstate.electronOneUser !== undefined &&
      [...appstate.electronOneUser][0] !== null ? (
        <ToDo
          token={token}
          name={name}
          userName={appstate.userInfo?.username}
        />
      ) : (
        <Empty style={{ position: 'absolute', top: '40%', left: '20%' }} />
      )}
    </div>
  );
});

export default ElectronPage;
