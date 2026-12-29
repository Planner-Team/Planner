import { Button } from 'antd';
import { observer } from 'mobx-react';
import { format, startOfWeek, addDays } from 'date-fns';
import { useAppState } from '../../../state/appState';
import styles from './StatisticsHeader.module.css';

type RangeMode = 'day' | 'week' | 'month';

interface Props {
  rangeMode: RangeMode;
  setRangeMode: (mode: RangeMode) => void;
}

const StatisticsHeader = observer(({ rangeMode, setRangeMode }: Props) => {
  const appState = useAppState();

  const rangeLabel =
    rangeMode === 'day' ? 'סיכום יומי' : rangeMode === 'week' ? 'סיכום שבועי' : 'סיכום חודשי';

  const rangeText = (() => {
    const work = appState.selectedDate ? new Date(appState.selectedDate) : new Date();
    if (rangeMode === 'day') return format(work, 'dd/MM/yyyy');
    if (rangeMode === 'week') {
      const start = startOfWeek(work, { weekStartsOn: 0 });
      return `${format(start, 'dd/MM')} - ${format(addDays(start, 6), 'dd/MM')}`;
    }
    return format(work, 'MM/yyyy');
  })();

  return (
    <div className={styles.header}>
      <div className={styles.rangeButtons}>
        <Button
          size="small"
          onClick={() => setRangeMode('day')}
          className={rangeMode === 'day' ? styles.rangeButtonActive : ''}
        >
          יום
        </Button>
        <Button
          size="small"
          onClick={() => setRangeMode('week')}
          className={rangeMode === 'week' ? styles.rangeButtonActive : ''}
        >
          שבוע
        </Button>
        <Button
          size="small"
          onClick={() => setRangeMode('month')}
          className={rangeMode === 'month' ? styles.rangeButtonActive : ''}
        >
          חודש
        </Button>
      </div>

      <div className={styles.centerSummary}>
        <span className={styles.summaryTitle}>{rangeLabel} - </span>
        <span className={styles.summaryDate}>{rangeText}</span>
      </div>
    </div>
  );
});

export default StatisticsHeader;