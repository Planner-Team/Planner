import { Shift, User } from '../../../../utils/types';
import styles from '../../../../pages/DepartmentTable/DepartmentTable.module.css';
import React from 'react';

interface Props {
  ifShiftExists: boolean;
  shift: Shift;
  user: User;
  addOrDeleteOrUpdateSlotToUser: (
    shift: Shift,
    user: User,
    date: Date,
    whatShiftExistInCell?: string[],
  ) => void;
  date: Date;
  slots: any[];
}

export const ShiftStatusCard: React.FC<Props> = React.memo(
  ({
    ifShiftExists,
    shift,
    user,
    addOrDeleteOrUpdateSlotToUser,
    date,
    slots,
  }) => {
    return (
      <div
        className={styles['user-status-card']}
        style={{
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
          borderRadius: 'var(--card-radius, 5px)',
        }}
      >
        <div
          className={styles['border-right']}
          style={{ background: ifShiftExists ? '#FC523E' : '#44C7A5' }}
          onClick={() => {
            addOrDeleteOrUpdateSlotToUser(shift, user, date, slots);
          }}
        >
          {ifShiftExists ? <span>הסר מהמשמרת</span> : <span>שיבוץ למשמרת</span>}
        </div>
        <span
          style={{
            marginRight: 20,
            zIndex: 1000,
            fontSize: 19,
            wordBreak: 'revert-layer',
          }}
        >
          {shift.title.length > 13
            ? shift.title.substring(0, 13) + '...'
            : shift.title}
        </span>
      </div>
    );
  },
);
