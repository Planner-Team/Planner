import { useMemo, useState } from 'react';
import { observer } from 'mobx-react';
import { useNavigate } from 'react-router-dom';
import { Button, Tooltip } from 'antd';
import { BarChartOutlined, UserOutlined, SettingOutlined } from '@ant-design/icons';
import { getDay } from 'date-fns';
import { useAppState } from '../../../state/appState';
import { getTextColor } from '../../../utils/getTextColor';
import styles from './ShiftsCards.module.css';
import { ShiftData } from '../../../utils/types';
import ShiftsModal from './ShiftsModal/ShiftsModal';

interface Props {
  filteredSlots: any[];
  rangeMode: 'day' | 'week' | 'month';
}

const dayMap: { [key: string]: number } = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
};

const StatsShiftCard = ({ shift, shiftDataObject, onEdit, filteredSlots }: any) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const bg = shift.color || '#3b82f6';
  const textColor = getTextColor(bg);
  const time = shift.isFullDay
    ? 'יום מלא'
    : `${shift.startTime} – ${shift.endTime}`;

  return (
    <>
      <div className={styles.statCard}>
        <div
          className={styles.statCardHeader}
          style={{ backgroundColor: bg, color: textColor }}
        >
          <span className={styles.statCardTitle}>{shift.title}</span>
        </div>

        <div className={styles.statCardBody}>
          <span className={styles.statCardTime}>{time}</span>

          <div className={styles.statBoxesRow}>
            <Tooltip title="כמות המשמרות">
              <div className={styles.statBox} style={{ borderColor: bg }}>
                <span className={styles.statBoxNumber}>
                  {shiftDataObject?.numOfShifts ?? 0}
                </span>
                <BarChartOutlined style={{ fontSize: '1.2rem' }} />
              </div>
            </Tooltip>
            <Tooltip title="כמות האנשים">
              <div className={styles.statBox} style={{ borderColor: bg }}>
                <span className={styles.statBoxNumber}>
                  {shiftDataObject?.numOfUser ?? 0}
                </span>
                <UserOutlined style={{ fontSize: '1.2rem' }} />
              </div>
            </Tooltip>
          </div>
        </div>

        <div className={styles.statCardFooter}>
          <Button
            className={styles.shiftsBtn}
            onClick={() => setIsModalOpen(true)}
          >
            איוש ומשמרות
          </Button>
          <Tooltip title="הגדרות">
            <Button
              className={styles.settingsBtn}
              style={{ backgroundColor: bg }}
              onClick={onEdit}
            >
              <SettingOutlined style={{ color: '#000', fontSize: '1rem' }} />
            </Button>
          </Tooltip>
        </div>
      </div>

      <ShiftsModal
        open={isModalOpen}
        shift={shift}
        filteredSlots={filteredSlots}
        onClose={() => setIsModalOpen(false)}
      />
    </>
  );
};

const ShiftsCards = observer(({ filteredSlots, rangeMode }: Props) => {
  const appState = useAppState();
  const navigate = useNavigate();

  const shiftCards = useMemo(
    () =>
      (appState.activeTeamShiftsAllTypes ?? [])
        .filter((shift: any) => !shift.archives && shift.type === 'shift')
        .map((shift: any) => {
          const shiftSlots = filteredSlots?.filter(
            (slot) => slot.shift?._id === shift._id,
          );

          const isNonRecurring = shift.nonRecurring === true;

          let numOfShifts: number;

          if (isNonRecurring) {
            numOfShifts = shiftSlots?.length ?? 0;
          } else {
            const activeDays = (shift?.daysOfWeek ?? []) as string[];
            const dateRange = appState.dateRange ?? [];

            numOfShifts = dateRange.reduce((count, date: any) => {
              const d = new Date(date);
              const dayNum = getDay(d);
              const dayKey = Object.keys(dayMap).find((k) => dayMap[k] === dayNum);
              if (dayKey && activeDays.includes(dayKey)) return count + 1;
              return count;
            }, 0);

            if (numOfShifts === 0) {
              numOfShifts = shiftSlots?.length ?? 0;
            }
          }

          const numOfUser =
            shiftSlots
              ?.filter((slot) => slot.users.length > 0)
              ?.map((slot) => slot.users.length)
              ?.reduce((total: number, users: number) => total + users, 0) ?? 0;

          const arrayOfFitShifts = shiftSlots?.map((slot) => slot._id);

          const shiftWithTask =
            appState.tasks?.filter((task) =>
              arrayOfFitShifts.includes(task.slotId),
            ) ?? [];

          const allTaskOfShifts = shiftWithTask
            ?.flatMap((task: any) =>
              task?.taskByUser?.flatMap((e: any) => e.tasks.map((t) => t)),
            )
            .filter(Boolean);

          const shiftDataObject: ShiftData = {
            numOfShifts,
            shiftWithTask: shiftWithTask.length,
            allTaskOfShifts: allTaskOfShifts.length,
            allTaskOfShiftsThatCompleted: allTaskOfShifts?.filter(
              (task: any) => task.completed === true,
            ).length,
            presentBetween:
              (allTaskOfShifts?.filter((task: any) => task.completed === true)
                .length /
                allTaskOfShifts.length) *
              100,
            numOfUser,
          };

          return (
            <div key={shift._id} className={styles.cardWrapper}>
              <StatsShiftCard
                shift={shift}
                shiftDataObject={shiftDataObject}
                onEdit={() => navigate(`/protected/config?editShift=${shift._id}`)}
                filteredSlots={filteredSlots}
              />
            </div>
          );
        }),
    [appState.activeTeamShiftsAllTypes, filteredSlots, appState.tasks, rangeMode, appState.selectedDate],
  );

  return (
    <div className={styles.part}>
      <div className={styles.partTitle}>חוסרים במשמרות</div>
      <div className={styles.cardsRow}>
        {shiftCards.length > 0 ? (
          shiftCards
        ) : (
          <span className={styles.emptyState}>אין משמרות בטווח זה</span>
        )}
      </div>
    </div>
  );
});

export default ShiftsCards;