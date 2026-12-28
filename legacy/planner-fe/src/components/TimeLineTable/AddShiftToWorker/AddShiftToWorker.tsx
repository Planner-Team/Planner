import { useAppState } from '../../../state/appState';
import { PopulatedSlot, Shift, User } from '../../../utils/types';
import styles from '../../../pages/DepartmentTable/DepartmentTable.module.css';
import { ShiftStatusCard } from './ShiftStatusCard/ShiftStatusCard';
import React from 'react';
import { Empty } from 'antd';
import { toJS } from 'mobx';
import { getAvailableShifts } from '../../../utils/timelineTable.utils';

interface Props {
  arrayOfShifts: Shift[][];
  slots: any[];
  user: User;
  addOrDeleteOrUpdateSlotToUser: (
    shift: Shift,
    user: User,
    date: Date,
    whatShiftExistInCell?: string[],
  ) => void;
  date: Date;
}

const dayOfWeek = {
  0: 'sunday',
  1: 'monday',
  2: 'tuesday',
  3: 'wednesday',
  4: 'thursday',
  5: 'friday',
  6: 'saturday',
};

export const AddShiftToWorker: React.FC<Props> = React.memo(
  ({ arrayOfShifts, slots, user, addOrDeleteOrUpdateSlotToUser, date }) => {
    // do check what array of shift to display and in that array to display the correct shifts work on days

    //TODO: replace with logic from timelineTable.utils
    const arrayOfShiftToUser: Shift[] = getAvailableShifts(
      arrayOfShifts,
      user.teamViewPermissions[0],
      date,
    );

    // The function checkIfShiftExists check if shift exists in the slots to determent if the color is red or green
    const checkIfShiftExists = (shift: Shift) => {
      return slots.find(
        (slot: PopulatedSlot) => slot.shift.title === shift.title,
      );
    };

    return (
      <div style={{ height: '100%', direction: 'rtl', borderRadius: 20 }}>
        <div
          className={styles['inputContainer']}
          style={{ color: '#334155', fontWeight: 600, marginBottom: 12 }}
        >
          {user.name}
        </div>

        <div className={styles['user-status-card-container']}>
          {arrayOfShiftToUser !== undefined &&
          arrayOfShiftToUser?.length !== 0 ? (
            arrayOfShiftToUser.map((shift: Shift) => {
              return (
                <ShiftStatusCard
                  ifShiftExists={checkIfShiftExists(shift)}
                  shift={shift}
                  user={user}
                  addOrDeleteOrUpdateSlotToUser={addOrDeleteOrUpdateSlotToUser}
                  date={date}
                  slots={slots}
                />
              );
            })
          ) : (
            <h3 style={{ color: '#334155' }}>אין משמרות ביום זה</h3>
          )}
        </div>
      </div>
    );
  },
);
