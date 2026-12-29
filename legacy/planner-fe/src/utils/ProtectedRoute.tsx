import { Navigate, Outlet } from 'react-router-dom';
import { observer } from 'mobx-react';
import { useAppState } from '../state/appState';

export const ProtectedRoute = observer(
  ({
    relevantRoles = [],
    // Default home ('/'), not the red 403 page: '/' is role-aware (DayScreen
    // for high levels, MyCalendar for everyone else), so a role switch or a
    // race can't strand the user on the full-page 403 anymore.
    navigateTo = '/',
    taskAssign,
  }: {
    relevantRoles?: string[];
    navigateTo?: string;
    taskAssign?: boolean;
  }) => {
    const appState = useAppState();

const validateRoles = (
  relevantRoles: string[],
  userRole: string,
): boolean => {
  // User has a relevant role? Always allowed
  if (relevantRoles.includes(userRole)) return true;

  // TaskAssign mode? Check permitTaskAssign on the active team members
  if (taskAssign) {
    return appState.activeTeamPermitTaskAssign;
  }

  return false;
};

    return validateRoles(
      relevantRoles,
      appState.userInfo?.role ?? 'NOT_PERMITED',
    ) ? (
      <Outlet />
    ) : (
      <Navigate to={navigateTo} />
    );
  },
);
