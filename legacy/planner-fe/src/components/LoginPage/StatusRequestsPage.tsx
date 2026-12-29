import { RequestRegister } from '../../utils/types';
import style from './loginPage.module.css';
import RequestCard from '../../pages/AdminPage/RequestCard';

type Props = { request: RequestRegister | null };

function StatusRequestsPage(props: Props) {
  return (
    <div
      style={{
        lineHeight: '10vh',
        display: 'flex',
        flexDirection: 'column',
        gap: '6vh',
        alignItems: 'center',
      }}
    >
      <div className={style['login_container']}>
        <text>סטטוס בקשות :</text>
        <div className={style['requests_container']}>
          {props.request && (
            <RequestCard editable={false} request={props.request} />
          )}
        </div>
      </div>
    </div>
  );
}

export default StatusRequestsPage;
