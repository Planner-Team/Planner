import styles from './AlignedDirectionShiftBoard.module.css';
import { PopulateSlot } from '../../utils/types';
import { isSameDay } from 'date-fns';
import { Card, Empty } from 'antd';
import { observer, useLocalObservable } from 'mobx-react';
import { useAppState } from '../../state/appState';
import ShiftCard from '../AssignPage/ShiftCard/ShiftCard';
import CustomDateHeader from '../../components/HomePageComponents/CustomDateHeader/CustomDateHeader';
import { indexFirst, userDayKey } from '../../utils/lookup';

type Props = {
  slots: PopulateSlot[];
  type: 'shift' | 'chore' | 'absence';
  date: Date;
  handleSelectEvent: (slot: PopulateSlot) => void;
};

const AlignedDirectionShiftBoard = observer((props: Props) => {
  const appState = useAppState();

  const getSlotsForDay = (day: Date) =>
    props.slots.filter((slot) => {
      if (appState.selectedShiftTypes?.length > 0) {
        return isSameDay(slot.date, day);
      }

      return isSameDay(slot.date, day) && slot?.shift?.type === 'shift';
    });
  const lookups = useLocalObservable(() => ({
    get absenceByUserDay() {
      return indexFirst(appState.usersInAbsence, (a) =>
        a.usersId.map((id) => userDayKey(id, a.date)),
      );
    },
    get choreByUserDay() {
      return indexFirst(appState.usersInChore, (c) =>
        c.usersId.map((id) => userDayKey(id, c.date)),
      );
    },
  }));
  return (
    <div className={styles['board']}>
      {appState.dateRange?.map((day, index) => {
        const daySlots = getSlotsForDay(day);

        return (
          <div
            className={styles['board-row']}
            key={day.toISOString?.() ?? index}
          >
            <div className={styles['day']}>
              <CustomDateHeader date={day} border={false} horizontal />
            </div>

            <div className={styles['body-cell']}>
              <Card
                bordered={false}
                size="small"
                className={styles['body-card']}
                styles={{
                  body: {
                    padding: '0px 10px 0 3px',
                    display: 'flex',
                    flexDirection: 'column',
                    height: '100%',
                  },
                }}
              >
                <div
                  className={styles['shifts']}
                  style={{
                    justifyContent:
                      daySlots.length === 0 ? 'center' : undefined,
                  }}
                >
                  {props.slots.length > 0 ? (
                    daySlots.map((slot) => (
                      <ShiftCard
                        key={
                          slot._id?.toString() ??
                          `${slot.shift._id}-${slot.date}`
                        }
                        slot={slot}
                        index={index}
                        type={props.type}
                        selectedSlots={[]}
                        setSelectedSlots={() => {}}
                        isFocus={[]}
                        setIsFocus={() => {}}
                        absenceByUserDay={lookups.absenceByUserDay}
                        choreByUserDay={lookups.choreByUserDay}
                        dropHandler={(e, slot, dates) => {}}
                        handleSelectEvent={props.handleSelectEvent}
                        canEdit={false}
                      />
                    ))
                  ) : (
                    <Empty imageStyle={{ height: 32 }} />
                  )}
                </div>
              </Card>
            </div>
          </div>
        );
      })}
    </div>
  );
});

export default AlignedDirectionShiftBoard;
