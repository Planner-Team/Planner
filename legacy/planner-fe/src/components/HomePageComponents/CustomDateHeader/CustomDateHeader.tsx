import React, { useMemo } from 'react';
import { observer } from 'mobx-react';
import moment from 'moment';
import { format } from 'date-fns';
import { useAppState } from '../../../state/appState';
import { specialDates } from '../../../utils/specialDates';
import styles from './CustomDateHeader.module.css';
import ChatBadge from '../ChatBadge/ChatBadge';
import { TaskModalTrigger } from '../../../pages/TeamPlan/TaskModal/TaskModalTrigger/TaskModalTrigger';

type Props = {
  date: Date;
  border?: boolean;
  horizontal?: boolean;
};

const DateInfo = ({
  className,
  dayOfWeek,
  dayOfMonth,
  specialDateName,
  reserveSpecialDate = false,
  children,
}: {
  className?: string;
  dayOfWeek: string;
  dayOfMonth: string;
  specialDateName?: string | null;
  reserveSpecialDate?: boolean;
  children?: React.ReactNode;
}) => (
  <div className={className}>
    <div className={styles.dayOfWeek}>{dayOfWeek}</div>
    <div className={styles.dayOfMonth}>{dayOfMonth}</div>

    {reserveSpecialDate ? (
      <div className={styles.specialDateSlot}>
        {specialDateName && <span className={styles.specialDate}>{specialDateName}</span>}
      </div>
    ) : (
      specialDateName && <span className={styles.specialDate}>{specialDateName}</span>
    )}

    {children}
  </div>
);

const CustomDateHeader = observer(({ date, border, horizontal = false }: Props) => {
  const appState = useAppState();
  const isDayView = appState.displayType === 'day';

  const safeDate = useMemo(() => {
    if (!date) return new Date();
    const d = date instanceof Date ? date : new Date(date);
    if (isNaN(d.getTime())) return new Date();
    return d;
  }, [date]);

  const dayOfWeek = useMemo(() => {
    if (!moment(safeDate).isValid()) return '';
    const dayIndex = moment(safeDate).day();
    const hebrewDays = [
      'יום ראשון',
      'יום שני',
      'יום שלישי',
      'יום רביעי',
      'יום חמישי',
      'יום שישי',
      'יום שבת',
    ];
    return hebrewDays[dayIndex];
  }, [safeDate]);

  const dayOfMonth = moment(safeDate).isValid()
    ? moment(safeDate).format('D/M')
    : '?';

  const specialDateName = useMemo(() => {
    if (!moment(safeDate).isValid()) return null;
    try {
      const dateStr = format(safeDate, 'dd/MM');
      return specialDates?.find((specialDate) =>
        specialDate.dates?.includes(dateStr),
      )?.name;
    } catch {
      return null;
    }
  }, [safeDate]);

  if (isDayView) {
    return (
      <div className={styles.dayContainer}>
        <DateInfo
          className={styles.dayDateInfo}
          dayOfWeek={dayOfWeek}
          dayOfMonth={dayOfMonth}
          specialDateName={specialDateName}
        />
      </div>
    );
  }

  if (horizontal) {
    return (
      <div
        className={styles.dayContainerHorizontal}
        style={{
          borderBottom: border ? '1px solid #00000034' : 'none',
        }}
      >
        <DateInfo
          className={styles.horizontalDateInfo}
          dayOfWeek={dayOfWeek}
          dayOfMonth={dayOfMonth}
          specialDateName={specialDateName}
          reserveSpecialDate
        />
        <div className={styles.horizontalActions}>
          <TaskModalTrigger date={safeDate} />
          <ChatBadge date={safeDate} />
        </div>
      </div>
    );
  }

  return (
    <div
      className={styles.dayContainer}
      style={{ borderBottom: border ? '1px solid #00000034' : '' }}
    >
      <DateInfo
        className={styles.verticalDateInfo}
        dayOfWeek={dayOfWeek}
        dayOfMonth={dayOfMonth}
        specialDateName={specialDateName}
        reserveSpecialDate
      >
        <TaskModalTrigger date={safeDate} showLabel />
      </DateInfo>
      <div style={{ alignItems: 'flex-start', marginRight: 'auto', padding: '0.6vw' }}>
        <ChatBadge date={safeDate} />
      </div>
    </div>
  );
});

export default CustomDateHeader;