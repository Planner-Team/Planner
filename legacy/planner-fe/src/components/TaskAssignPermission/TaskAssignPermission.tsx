import { FunctionComponent } from 'react';
import { Switch } from 'antd';
import { useAppState } from '../../state/appState';
import { observer } from 'mobx-react';
import { runInAction } from 'mobx';
import style from './TaskAssignPermission.module.css';
import { ConfigProvider } from 'antd';

const TaskAssignPermission: FunctionComponent = observer(() => {
  const appState = useAppState();


  const onChangeCheck = (e: boolean) => {
    const teamId = appState.activeTeamId;
    if (teamId) {
      runInAction(() => {
        appState.updateTeam({ permitTaskAssign: e }, teamId);
      });
    }
  };

  return appState?.userInfo?.role !== 'readonly' ? (
    <div className={style.card} data-tour="taskAssign-permission">
      <div className={style.firstline}>
        <div>הרשאות שיבוץ מטלות בידי</div>
        <ConfigProvider
          theme={{
            token: {
              colorPrimary: '#26bfbf',
            },
          }}
        >
          <Switch
            className={style.mySwitch}
            size="small"
            value={appState.activeTeamPermitTaskAssign}
            checkedChildren="ON"
            unCheckedChildren="OFF"
            onChange={onChangeCheck}
          />
        </ConfigProvider>
      </div>
    </div>
  ) : null;
});

export default TaskAssignPermission;