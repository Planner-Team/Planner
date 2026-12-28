import Styles from './ActiveUsers.module.css';
import { observer } from 'mobx-react';
import { useMemo } from 'react';
import { useAppState } from '../../../state/appState';
import getUserDataForTeam from '../../../utils/archiveState';
import ColleagueList from './ColleagueList/ColleagueList';
import { useLocation } from 'react-router-dom';
import { isActiveInDateRange } from '../../../utils/isActiveInDateRange';
import { addDays, eachDayOfInterval, endOfWeek, startOfWeek } from 'date-fns';

const ActiveUsers = observer(() => {
  const appState = useAppState();
  const location = useLocation();
  const colleagueList = appState.activeTeamUsers;

  // The onCall list owns its own dateRange span
  const listRange = useMemo(() => {
    const anchor = appState.selectedDate;
    const start = startOfWeek(anchor);
    return eachDayOfInterval({
      start,
      end:
        location.pathname === '/protected/shifts'
          ? addDays(start, 13)
          : endOfWeek(anchor),
    });
  }, [location.pathname, appState.selectedDate]);

  const commonConditions = (colleagueDisplay) => {
    return (
      colleagueDisplay.active === true &&
      !getUserDataForTeam(colleagueDisplay, appState.activeTeamId ?? '')
        .archive &&
      (colleagueDisplay.role === 'teamLead' ||
        colleagueDisplay.role === 'readonly')
    );
  };
  const colleaguesonCallTrue = colleagueList
    ?.filter(
      (colleagueDisplay) =>
        colleagueDisplay.isonCall === true &&
        isActiveInDateRange(colleagueDisplay, listRange) &&
        commonConditions(colleagueDisplay),
    )
    .filter((user) => {

      if (
        !['/taskAssigner/chores', '/protected/absence'].includes(location.pathname)
      ) {
        return true;
      }
      let test = user.activeDates.filter((active) => {
        return active.team === appState.activeTeamId;
      });
      if (
        test[0]?.date.some((date) => {
          return (
            new Date(new Date(date).setHours(0, 0, 0, 0)).getTime() ===
            new Date(appState.selectedDate.setHours(0)).getTime()
          );
        })
      ) {
        return true;
      } else return false;
    });
  const colleaguesonCallFalse = colleagueList?.filter(
    (colleagueDisplay) =>
      colleagueDisplay.isonCall === false &&
      commonConditions(colleagueDisplay),
  );

return (
  <div className={Styles.activeUsersContainer} data-tour="active-users">
    <ColleagueList
      style={'basic'}
      activeUsers={colleaguesonCallFalse}
      title="חברי צוות"
    />
    <ColleagueList
      style={'onCall'}
      activeUsers={colleaguesonCallTrue}
      title="onCall פעילים"
    />
  </div>
);
});

export default ActiveUsers;
