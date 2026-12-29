import { Badge, Tooltip } from 'antd';
import { PopulatedSlot, Shift, Slot, User } from '../../utils/types';
import styles from './DepartmentTable.module.css';
const UserStatusCardComponent = ({
  user,
  foundUserExistsInSlot,
  anyTypeOfslotsWithUser,
  shift,
  isSlot,
  actionOnUserToShift,
  createSlot,
  teamToDispaly,
  matchingSlots,
  date,
  getSlotStatus,
}) => {
  const getUserColor = (user: User, slots: Slot, shift: Shift) => {
    const slotStatus = getSlotStatus(user, slots, shift);
    return slotStatus.hasSlotButNotInShift
      ? 'rgb(255, 136, 0)'
      : slotStatus.hasSlotInShift
        ? '#FC523E'
        : '#44C7A5';
  };
  const Point = ({ color = 'green', text = '' }) => {
    return (
      <div
        style={{
          width: text != '' ? 18 : 6,
          height: text != '' ? 18 : 6,
          backgroundColor: color,
          borderRadius: '50%',
          border: '1px solid gray',
        }}
      >
        <span
          style={{
            fontSize: 11,
            color: 'white',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {text}
        </span>
      </div>
    );
  };

  return (
    <div
      className={styles['user-status-card']}
      onClick={() =>
        foundUserExistsInSlot?.length > 0
          ? actionOnUserToShift(isSlot, user, false)
          : isSlot
            ? actionOnUserToShift(isSlot, user, true)
            : createSlot(shift, date, user, teamToDispaly)
      }
    >
      <div
        className={styles['border-right']}
        style={{ background: getUserColor(user, matchingSlots, shift) }}
      >
        {foundUserExistsInSlot?.length > 0 ? (
          <span>הסר מהמשמרת</span>
        ) : (
          <span>שיבוץ למשמרת</span>
        )}
      </div>
      <span
        style={{
          marginRight: 20,
          zIndex: 1000,
          fontSize: 19,
          wordBreak: 'revert-layer',
        }}
      >
        {user.name.length > 13 ? user.name.substring(0, 13) + '...' : user.name}
      </span>

      <Tooltip
        title={
          anyTypeOfslotsWithUser?.length > 2 && (
            <div>
              {anyTypeOfslotsWithUser?.map((userSlot: PopulatedSlot) => (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'end',
                  }}
                >
                  <span
                    style={{
                      fontWeight: shift._id === userSlot.shift._id ? 900 : 100,
                      textDecoration:
                        shift._id === userSlot.shift._id ? 'underline' : 'none',
                      marginRight: 7,
                    }}
                  >
                    {userSlot.shift.title}
                  </span>
                  <Point color={userSlot.shift.color} />
                </div>
              ))}
            </div>
          )
        }
      >
        <div className={styles['usersshiftContainer']}>
          {anyTypeOfslotsWithUser
            ?.slice(0, 2)
            ?.map((userSlot: PopulatedSlot) => {
              return (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Point color={userSlot.shift.color} text={''} />
                  <span
                    style={{
                      fontWeight: shift._id === userSlot.shift._id ? 900 : 400,
                      textDecoration:
                        shift._id === userSlot.shift._id ? 'none' : 'none',
                      marginRight: 7,
                      fontSize: 12,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {userSlot.shift.title.length > 19
                      ? userSlot.shift.title.substring(0, 19) + '...'
                      : userSlot.shift.title}
                  </span>
                </div>
              );
            })}
          {anyTypeOfslotsWithUser?.length > 2 && (
            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                width: '100%',
                alignItems: 'center',
              }}
            >
              <Point
                color={'#2B2F3E'}
                text={`${anyTypeOfslotsWithUser?.length}+`}
              />
            </div>
          )}
        </div>
      </Tooltip>
    </div>
  );
};

export default UserStatusCardComponent;
