import style from './UserDetails.module.css';
import frame from '../../../../media/electronPageMedia/Frame.svg';
import Photo from '../../../../utils/Photo';
import { Tooltip } from 'antd';

type Props = {
  typeOfShift: any;
  infoBySlot: boolean;
  name: string;
  userName: string;
  workId?: string;
};

const UserDetails = (props: Props) => {
  return (
    <div className={style.presntUserContainer}>
      <div className={style.headerTextContainer}>
        <div className={style.profileContainer}>
          <Photo
            big={true}
            workId={props.workId}
            username={props.userName}
            name={props.name}
          />
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            width: '80%',
          }}
        >
          <span className={style.headerText}>
            <Tooltip title={props.name}>
              {props.name?.length > 11
                ? props.name.substring(0, 11) + '..'
                : props.name}
            </Tooltip>
          </span>
          <span style={{ marginRight: 20, fontSize: '12px' }}>
            {props.userName}
          </span>
        </div>
        <div className={style.iconContainer}>
          <img src={frame} alt="" />
        </div>
      </div>
    </div>
  );
};

export default UserDetails;
