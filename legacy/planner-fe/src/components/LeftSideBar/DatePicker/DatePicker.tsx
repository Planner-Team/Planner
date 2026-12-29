import { Calendar } from 'antd';
import dayjs, { Dayjs } from 'dayjs';
import CalendarHeader from './CalendarHeader';
import styles from './DatePicker.module.css';
import { observer } from 'mobx-react';
import { useAppState } from '../../../state/appState';

const DatePicker = observer(() => {
  const appState = useAppState();

  const handleSelect = (d: Dayjs) => {
    appState.setSelectedDate([d.toDate()]);
    appState.selectedDate = d.toDate();
  };

  const dateCellRender = (current: Dayjs) => {
    const isSelected = current.isSame(dayjs(appState.selectedDate), 'date');
    const isToday = current.isSame(dayjs(), 'date');
    return (
      <div className={`${isSelected ? styles.selecteDate : styles.date} ${isToday ? styles.isToday : ''}`}>
        {current.date()}
      </div>
    );
  };

  return (
    <div className={styles.calendarWrapper} data-tour="date-picker">
      <Calendar
        key={appState.selectedDate.toISOString()}
        value={dayjs(appState.selectedDate)}
        fullCellRender={dateCellRender}
        onSelect={handleSelect}
        fullscreen={false}
        headerRender={() => (
          <CalendarHeader
            date={dayjs(appState.selectedDate)}
            setDate={(d: Dayjs) => {
              appState.selectedDate = d.toDate();
              appState.setSelectedDate([d.toDate()]);
            }}
          />
        )}
      />
    </div>
  );
});

export default DatePicker;