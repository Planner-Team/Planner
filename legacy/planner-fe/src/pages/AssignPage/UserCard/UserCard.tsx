import { useRef, useState } from 'react';
import styles from './userCard.module.css';
import { Tooltip } from 'antd';
import { PopulateUser, PopulateSlot } from '../../../utils/types';
import Photo from '../../../utils/Photo';
import { CloseCircleFilled } from '@ant-design/icons';
import { observer } from 'mobx-react';
import { useAppState } from '../../../state/appState';
import { UsersInChores } from '../AssignPage';

type Props = {
  user: PopulateUser;
  userInAbsenced?: UsersInChores | false;
  userInChore?: UsersInChores | false;
  userInShift?: UsersInChores | false;
  slot?: PopulateSlot;
  canEdit?: boolean; // default true
};

const UserCard = observer((props: Props) => {
  const appState = useAppState();
  const ref = useRef<HTMLDivElement | null>(null);
  const [isInCard, setIsInCard] = useState<boolean>(false);

  const HandleXBtnClick = async (
    e: React.MouseEvent<HTMLDivElement, MouseEvent>,
  ) => {
    e.stopPropagation();
    if (props.slot?._id) {
      appState.removeUserFromSlotTask(props.user._id.toString(), [
        props.slot?._id.toString(),
      ]);
      appState.removeUserFromSlot(
        props.user._id.toString(),
        props.slot?._id.toString(),
      );
    }
  };

  const handleDragStart = (e: React.DragEvent<HTMLDivElement>) => {
    // ❌ אם יש slot – הכרטיס משובץ, אסור לגרור
    if (props.slot?._id) {
      e.preventDefault();
      return;
    }

    e.stopPropagation();
    e.dataTransfer.setData(
      'text',
      JSON.stringify({
        type: 'shift',
        user: props.user,
        from: 'userCard',
      }),
    );
    e.dataTransfer.effectAllowed = 'move';
  };

  return (
    <div
      className={styles['container']}
      data-tour="user-card"
      draggable={props.canEdit !== false && !props.slot?._id}
      onDragStart={handleDragStart}
    >
      {props.userInAbsenced ? (
        <Tooltip title={props.userInAbsenced.title}>
          <div className={styles['absence-title']}>
            {props.userInAbsenced.title}
          </div>
        </Tooltip>
      ) : props.userInChore ? (
        <Tooltip
          title={props.userInChore.startTime + '-' + props.userInChore.endTime}
        >
          <div className={styles['absence-title']}>
            {props.userInChore.title}
          </div>
        </Tooltip>
      ) : props.userInShift ? (
        <div className={styles['absence-title']}>במשמרת</div>
      ) : null}

      <div
        ref={ref}
        onMouseEnter={() => setIsInCard(true)}
        onMouseLeave={() => setIsInCard(false)}
        className={`${styles['user-card']} ${
          (props.userInAbsenced || props.userInChore || props.userInShift) &&
          styles['absenced-user-card']
        }`}
      >
        <Photo
          big={false}
          workId={props.user.workId}
          username={props.user?.username}
          name={props.user.name}
        />
        <div className={styles['name-wrapper']}>
          <Tooltip title={props.user.name} placement="top">
            <div className={styles['name']}>{props.user.name}</div>
          </Tooltip>
        </div>

        {props.canEdit !== false &&
          (props.slot?.shift.type === 'shift' ||
            props.slot?.shift.type === 'chore' ||
            props.slot?.shift.type === 'absence') && (
            <Tooltip color="gray" title="הסרה מהשיבוץ">
              <div
                style={{ display: isInCard ? 'block' : 'none' }}
                className={styles['Xbtn']}
                onClick={HandleXBtnClick}
              >
                <CloseCircleFilled />
              </div>
            </Tooltip>
          )}
      </div>
    </div>
  );
});

export default UserCard;