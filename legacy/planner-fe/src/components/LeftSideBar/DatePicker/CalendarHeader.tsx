import { useCallback } from 'react';
import { Dropdown } from 'antd';
import dayjs, { Dayjs } from 'dayjs';
import { LeftOutlined, RightOutlined } from '@ant-design/icons';
import styles from './DatePicker.module.css';

dayjs.locale('he');

const MONTH_FORMAT = 'MMMM';
const YEAR_FORMAT = 'YYYY';

const HEBREW_MONTHS = [
  'ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני',
  'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'
];

interface CalendarHeaderProps {
  date: Dayjs;
  setDate: (date: Dayjs) => void;
}

const CalendarHeader = ({ date, setDate }:CalendarHeaderProps) => {
  const navigateMonth = useCallback(
    (direction: 'prev' | 'next') => {
      const action = direction === 'prev' ? 'subtract' : 'add';
      setDate(dayjs(date)[action](1, 'month'));
    },
    [date, setDate]
  );

  const handleMonthSelect = useCallback(
    (monthIndex: number) => {
      setDate(date.month(monthIndex));
    },
    [date, setDate]
  );

  const handleYearSelect = useCallback(
    (year: number) => {
      setDate(date.year(year));
    },
    [date, setDate]
  );

  const currentYear = date.year();
  const years = Array.from({ length: 10 }, (_, i) => currentYear - 5 + i);

  const monthMenuItems = HEBREW_MONTHS.map((month, index) => ({
    key: String(index),
    label: (
      <p style={{textAlign: 'right', margin: '0'}}>{month}</p>
    ),
    onClick: () => handleMonthSelect(index),
  }));

  const yearMenuItems = years.map((year) => ({
    key: String(year),
    label: (
      <p style={{margin:'0'}}>{year}</p>
    ),
    onClick: () => handleYearSelect(year),
  }));

  return (
    <div className={styles.headerContainer}>
      <button
        type="button"
        className={styles.navButton}
        onClick={() => navigateMonth('prev')}
        aria-label="Previous month"
      >
        <RightOutlined />
      </button>

      <div className={styles.monthYear}>
        <Dropdown
          menu={{ items: monthMenuItems }}
          trigger={['click']}
          placement="bottomRight"
        >
          <button type="button" className={styles.monthYearBtn}>
            {date.format(MONTH_FORMAT)}
          </button>
        </Dropdown>

        <Dropdown
          menu={{ items: yearMenuItems }}
          trigger={['click']}
          placement="bottomRight"
        >
          <button type="button" className={styles.monthYearBtn}>
            {date.format(YEAR_FORMAT)}
          </button>
        </Dropdown>
      </div>

      <button
        type="button"
        className={styles.navButton}
        onClick={() => navigateMonth('next')}
        aria-label="Next month"
      >
        <LeftOutlined />
      </button>
    </div>
  );
};

export default CalendarHeader;