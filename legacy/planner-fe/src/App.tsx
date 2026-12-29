import { useEffect, useRef, useState } from 'react';
import './App.css';
import Config from './pages/Config/Config';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { ConfigProvider, App as AntApp, theme } from 'antd';
import { ProtectedRoute } from './utils/ProtectedRoute';
import 'dayjs/locale/he';
import { ErrorBoundary } from 'react-error-boundary';
import { ROLES } from './utils/types';
import UsersScreen from './pages/Users/UsersScreen';
import AppLayout from './components/Layout/Layout';
import he_IL from 'antd/lib/locale/he_IL';
import { authenticateUser, setAuthToken } from './services/apiService';
import { useAppState } from './state/appState';

import { observer } from 'mobx-react';
import NotesPage from './pages/Notes/NotesPage';
import Loading from './Loading';
import SetCookiePage from './pages/Cookies/SetCookie';
import useSessionStorage from './hooks/useSessionStorage';
import ErrorPage from './components/ErrorPage/ErrorPage';
import { navigateTo } from './utils/navigate';
import Statistics from './pages/Statistics/Statistics';
import LoginPage from './components/LoginPage/LoginPage';
import AdminPage from './pages/AdminPage/AdminPage';
import IGNORED_PATHS from './utils/ignoredPaths';
import io from 'socket.io-client';
import ElectronPage from './pages/ElectronPage/ElectronPage';
import DayScreen from './pages/DayScreen/DayScreen';
import DepartmentTablePage from './pages/DepartmentTable/DepartmentTablePage';
import AssignPage from './pages/AssignPage/AssignPage';
import MyCalendar from './pages/TeamPlan/TeamPlan';
import AdminStatistics from './pages/AdminStatistics/AdminStatistics';
import DutyTable from './pages/DutyTable/DutyTable';
import TimeLineTable from './components/TimeLineTable/TimeLineTable';
import { enable as enableDarkReader, disable as disableDarkReader } from 'darkreader';

const App = observer(() => {
  const token: RegExpMatchArray | string | null =
    document.cookie.match(/user-token=([^;]+)/);

  const [isDark, setIsDark] = useState<boolean>(() => {
    const saved = localStorage.getItem('darkMode');
    return saved === 'true';
  });

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      requestAnimationFrame(() => {

        localStorage.setItem('darkMode', String(isDark));
        document.documentElement.classList.toggle('dark', isDark);

        if (isDark) {
          enableDarkReader(
            { mode: 1 },
            {
              invert: [],
              css: '',
              ignoreInlineStyle: ['.dark-color-exact'],
              ignoreImageAnalysis: [],
              disableStyleSheetsProxy: false,
              ignoreCSSUrl: [],
            },
          );
        } else {
          disableDarkReader();
        }
      })
    })
    return () => cancelAnimationFrame(frame)
  }, [isDark]);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isUnautorized, setIsUnauthourized] = useSessionStorage<boolean>(
    'isUnauthorized',
    false,
  );
  const [pathname] = useSessionStorage<string>(
    'pathname',
    IGNORED_PATHS.includes(window.location.pathname)
      ? '/'
      : window.location.pathname,
  );
  const socketRef = useRef<any>(null);
  const appState = useAppState();

  useEffect(() => {
    const socketUrl = process.env.REACT_APP_SOCKET;
    socketRef.current = io(socketUrl);

    const handleConnect = () => {
      if (socketRef.current?.id) {
        appState.setSocketId(socketRef.current.id);
      }
    };

    const handleSlotUpdate = () => {
      appState.setSocketRefetch();
    };

    socketRef.current.on('connect', handleConnect);
    socketRef.current.on('slotUpdate', handleSlotUpdate);

    return () => {
      if (socketRef.current) {
        socketRef.current.off('connect', handleConnect);
        socketRef.current.off('slotUpdate', handleSlotUpdate);
        socketRef.current.close();
      }
    };
  }, []);

  useEffect(() => {
    const getToken = async () => {
      if (appState.userInfo?.role === 'visitor') {
        navigateTo(`/register/${appState.userInfo?.username}`);
        return;
      }

      if (isUnautorized && !token) {
        navigateTo('/notAuth');
        return;
      }
      if (!token && process.env.REACT_APP_ENV === 'prod') {
        authenticateUser();
      } else if (!token && process.env.REACT_APP_ENV === 'dev') {
        await appState.loadData();
      } else if (token) {
        setAuthToken(token[1]);
        await appState.loadData();
        await appState.fetchMyTeams();
        sessionStorage.removeItem('pathname');
      }
    };
    getToken();
  }, []);

  useEffect(() => {
    // Waiting for approval: the only page open to them is the join request
    if (appState.userInfo?.role === 'visitor') {
      navigateTo(`/register/${appState.userInfo.username}`);
      return;
    }
    const userToken = document.cookie.match(/user-token=([^;]+)/);

    if (userToken) {
      setAuthToken(userToken[1]);
      appState.fetchMyTeams();
    }
  }, [appState.userInfo]);

  useEffect(() => {
    setTimeout(() => {
      setIsLoading(false);
    }, 2000);
  }, []);

  const router = createBrowserRouter([
    isLoading
      ? {
        path: '*',
        element: (
          <AppLayout isDark={isDark} onToggleDark={setIsDark} />
        ),
        children: [{ path: '*', index: true, element: <Loading /> }],
      }
      : {
        path: '/',
        element: (
          <AppLayout isDark={isDark} onToggleDark={setIsDark} />
        ),
        children: [
          {
            index: true,
            element:
              appState.userInfo?.role === 'admin' ||
                appState.userInfo?.role === 'departmentLead' ||
                appState.userInfo?.role === 'departmentHead' ? (
                <DayScreen />
              ) : (
                <MyCalendar />
              ),
          },
          {
            path: 'duty',
            element: <DutyTable />,
          },
          {
            path: 'protected',
            element: (
              <ProtectedRoute
                relevantRoles={[
                  ROLES.TEAM_LEAD,
                  ROLES.ADMIN,
                  ROLES.COMPLEX_LEAD,
                  ROLES.DEPARTMENT_LEAD,
                  ROLES.READ_ONLY_LEAD,
                ]}
              />
            ),
            children: [
              {
                path: 'config',
                element: <Config />,
              },
              {
                path: 'adminPage',
                element: <AdminPage />,
              },
              {
                path: 'shifts',
                element: <AssignPage type="shift" />,
              },
              {
                path: 'chores',
                element: <AssignPage type="chore" />,
              },
              {
                path: 'absence',
                element: <AssignPage type="absence" />,
              },
              {
                path: 'shibutzByUsers',
                element: <AssignPage type="shibutzByUsers" />,
              },
              {
                path: 'users',
                element: (
                  <UsersScreen
                    isAdmin={appState?.userInfo?.role === 'admin' ? true : false}
                    team={appState.activeTeamId}
                  />
                ),
              },
              {
                path: 'notes',
                element: <NotesPage />,
              },
              {
                path: 'excel',
                element: <TimeLineTable />,
              },
              {
                path: 'statistics',
                element: <Statistics />,
              },
              {
                path: 'tables',
                element: <DepartmentTablePage />,
              },
              {
                path: 'duty',
                element: <DutyTable />,
              },
              {
                path: 'mainpage',
                element: <MyCalendar />,
              },
              {
                path: 'protected',
                element: (
                  <ProtectedRoute
                    relevantRoles={[
                      ROLES.TEAM_LEAD,
                      ROLES.ADMIN,
                      ROLES.COMPLEX_LEAD,
                      ROLES.DEPARTMENT_LEAD,
                      ROLES.READ_ONLY_LEAD,
                    ]}
                  />
                ),
                children: [
                  {
                    path: 'config',
                    element: <Config />,
                  },
                  {
                    path: 'shifts',
                    element: <AssignPage type="shift" />,
                  },
                  {
                    path: 'chores',
                    element: <AssignPage type="chore" />,
                  },
                  {
                    path: 'absence',
                    element: <AssignPage type="absence" />,
                  },
                  {
                    path: 'users',
                    element: (
                      <UsersScreen
                        isAdmin={appState?.userInfo?.role === 'admin' ? true : false}
                        team={appState.activeTeamId}
                      />
                    ),
                  },
                  {
                    path: 'notes',
                    element: <NotesPage />,
                  },
                  {
                    path: 'statistics',
                    element: <Statistics />,
                  },
                  {
                    path: 'tables',
                    element: <DepartmentTablePage />,
                  },
                  {
                    path: 'mainpage',
                    element: <MyCalendar />,
                  },
                ],
              },
              {
                path: 'admin',
                element: (
                  <ProtectedRoute
                    relevantRoles={[ROLES.ADMIN, ROLES.COMPLEX_LEAD, ROLES.DEPARTMENT_LEAD]}
                  />
                ),
                children: [
                  {
                    path: 'day',
                    element: <DayScreen />,
                  },
                ],
              },
            ],
          },
          {
            path: 'private',
            element: (
              <ProtectedRoute relevantRoles={[ROLES.ADMIN]} />
            ),
            children: [
              {
                path: 'adminPage',
                element: <AdminPage />,
              },
              {
                path: 'adminStatistics',
                element: <AdminStatistics />,
              },
            ],
          },
          {
            path: 'taskAssigner',
            element: (
              <ProtectedRoute
                taskAssign={true}
                relevantRoles={[
                  ROLES.TEAM_LEAD,
                  ROLES.ADMIN,
                  ROLES.COMPLEX_LEAD,
                  ROLES.DEPARTMENT_LEAD,
                  ROLES.READ_ONLY_LEAD,
                  ROLES.TASK_ASSIGN,
                ]}
              />
            ),
            children: [
              {
                path: 'chores',
                element: <AssignPage type="chore" taskAssign={true} />,
              },
              {
                path: 'shibutzByUsers',
                element: <AssignPage type="shibutzByUsers" taskAssign={true} />,
              },
            ],
          },
        ],
      },

    {
      path: '/register/:username',
      element: <LoginPage />,
    },
    { path: '/setCookie', element: <SetCookiePage pathname={pathname} /> },
    {
      path: '/serverError',
      element: (
        <ErrorPage status="500" title="500" subTitle="מצטערים, משהו השתבש" />
      ),
    },
    {
      path: 'electron',
      element: <ElectronPage />,
    },

    {
      path: '/notAuth',
      element: (
        <ErrorPage
          status="403"
          title="403"
          subTitle="Sorry, you are not authorized to access this page."
          setIsUnauthorized={setIsUnauthourized}
          linkText="חזרה לדף הבית"
          to="/"
        />
      ),
    },
    {
      path: '*',
      element: (
        <ErrorPage
          status="404"
          title="404"
          subTitle="המשאב אליו אתה מנסה לגשת אינו זמין"
          linkText="חזרה לדף הבית"
          to="/"
        />
      ),
    },
  ]);

  return (
    <AntApp>
      <ConfigProvider
        locale={he_IL}
        theme={{
          algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
          token: { colorPrimary: '#26bfbf', fontFamily: 'Varela, sans-serif' },
        }}
      >
        <ErrorBoundary fallback={<div>שגיאה!</div>}>
          <RouterProvider router={router} />
        </ErrorBoundary>
      </ConfigProvider>
    </AntApp>
  );
});

export default App;