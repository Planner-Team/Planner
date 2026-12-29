import classes from './SecondTab.module.css';
import { observer } from 'mobx-react';
import { useAppState } from '../../../state/appState';
import { Button, Empty } from 'antd';
import { manageLongName } from '../FirstTab/FirstTab';
import dayjs from 'dayjs';
import generateOnCallReport from '../../../utils/onCallReport';

const SecondTab = observer(() => {
  const appState = useAppState();

  const seen = new Set();

  const allUsers: any = appState.myTeams.flatMap((team) => team.members);
  const result = allUsers
    .filter((user) => {
      if (user.isonCall && !seen.has(user.name)) {
        seen.add(user.name);
        return true;
      }
      return false;
    })
    .map((user) => {
      const activeDate = user.activeDates?.find((activeDate) => {
        return activeDate?.date?.some((date) =>
          dayjs(date).isSame(appState.selectedDate, 'day'),
        );
      });
      if (activeDate) {
        const teamName = appState.myTeams.find(
          (team) => team._id === activeDate?.team,
        )?.name;
        return {
          name: user.name,
          teamName: teamName,
        };
      }
    })
    .filter((item) => item !== undefined);

  const report = () => {
    let teamsData: any = [];
    appState.myTeams.forEach((team) => {
      let users = team.members.filter((user: any) => {
        return user.isonCall;
      });
      team.members = users;
      let teamData = {
        teamName: team?.name ?? '',
        name: team._id ?? '',
        users: team.members,
      };
      teamsData.push(teamData);
    });

    generateOnCallReport(teamsData);
  };

  return (
    <div className={classes['wrap']}>
      <div className={classes['head']}>
        <h4>{'onCall מזומנים להיום'}</h4>
        <Button type="primary" onClick={report}>
          דו"ח{' '}
        </Button>
      </div>
      <div className={classes['body']}>
        {result.length > 0 ? (
          result?.map((row) => (
            <div className={classes['card']}>
              <div
                style={{
                  backgroundColor: 'grey',
                  color: 'grey',
                }}
                className={classes['color']}
              ></div>
              <div className={classes['text']}>
                <div className={classes['header']}>{row.teamName}</div>
                <div className={classes['data']}>
                  <div className={classes['name']}>
                    {manageLongName(row.name)}
                  </div>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div style={{ marginTop: '1vh' }}>
            <Empty />
          </div>
        )}
      </div>
    </div>
  );
});

export default SecondTab;
