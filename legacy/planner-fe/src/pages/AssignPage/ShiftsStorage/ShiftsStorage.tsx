import styles from './choreStorage.module.css';
import { Shift } from '../../../utils/types';
import { Tooltip } from 'antd';
import { UsersInChores } from '../AssignPage';
import { DragOutlined } from '@ant-design/icons';
import { getTextColor } from '../../../utils/getTextColor';

type Props = {
  shifts: Shift[];
  usersInAbsence: UsersInChores[];
  type: 'shift' | 'chore' | 'absence';
};

const ShiftsStorage = (props: Props) => {
  const filteredShifts = props.shifts.filter((shift) => !shift.archives);
  const hasShifts = filteredShifts.length > 0;

  const title =
    props.type === 'shift'
      ? 'משמרות לשיבוץ'
      : props.type === 'chore'
        ? 'מטלות לשיבוץ'
        : 'חופשות לשיבוץ';


  return (
    <div className={`${styles.wrapper} ${!hasShifts ? styles.emptyState : ''}`}>
      <span className={styles.title}>{title}</span>

      <div className={styles.container}>
        {hasShifts ? (
          filteredShifts.map((shift) => (
            <div
              key={shift._id?.toString()}
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData(
                  'text/plain',
                  JSON.stringify({
                    type: 'slot',
                    slot: shift,
                    from:
                      shift.type === 'shift' && shift.nonRecurring === false
                        ? shift?._id
                        : 'userCard',
                  }),
                );
              }}
            >
              <div
                style={{
                  backgroundColor: `${shift.color}`,
                  color: getTextColor(shift.color),
                }}
                className={styles.slot}
              >
                <div className={styles.drag}>
                  <DragOutlined />
                </div>
                <Tooltip
                  overlayStyle={{ direction: 'rtl' }}
                  title={shift.title + '\n' + shift.notes}
                  placement="topRight"
                >
                  <span className={styles.titleText}>{shift.title}</span>
                </Tooltip>
                <span className={styles.time}>
                  {shift.endTime + ' - ' + shift.startTime}
                </span>
              </div>
            </div>
          ))
        ) : (
          <div className={styles.emptyBox}>
            <span>אין {props.type === 'shift' ? 'משמרות' : props.type === 'chore' ? 'מטלות' : 'חופשות'} לשיבוץ</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default ShiftsStorage;