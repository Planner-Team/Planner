import { ConfigProvider, TimePicker } from 'antd';
import moment from 'moment';
import dayjs, { Dayjs } from 'dayjs';
import styles from './TimeInputConfig.module.css';

interface TimeInputProps {
  startTime: string;
  endTime: string;
  onChangeStartTime: (value: string) => void;
  onChangeEndTime: (value: string) => void;
  disabled?: boolean;
  minimalStyle?: boolean;
  hasError?: boolean;
}

const format = 'HH:mm';

export default function TimeInputConfig({
  startTime,
  endTime,
  onChangeStartTime,
  onChangeEndTime,
  disabled,
  minimalStyle,
  hasError = false,
}: TimeInputProps) {
  const handleStartTimeChange = (time: Dayjs | null) => {
    if (time) {
      onChangeStartTime(time.format(format));
    } else {
      onChangeStartTime('');
    }
  };

  const handleEndTimeChange = (time: Dayjs | null) => {
    if (time) {
      onChangeEndTime(time.format(format));
    } else {
      onChangeEndTime('');
    }
  };

  return (
    <div className={`${styles.timeInputContainer} ${hasError ? styles.errorContainer : ''}`}>
      <ConfigProvider
        timePicker={{ className: styles.TimeInput }}
      >
        <TimePicker
          value={startTime ? dayjs(moment(startTime, format).format()) : null}
          onChange={handleStartTimeChange}
          format={format}
          placeholder="התחלה"
          disabled={disabled}
          className={styles.TimeInput}
          popupClassName={styles.timePickerPopup}
          changeOnScroll
          needConfirm={false}
          suffixIcon={minimalStyle && null}
        />

        <TimePicker
          value={endTime ? dayjs(moment(endTime, format).format()) : null}
          onChange={handleEndTimeChange}
          format={format}
          placeholder="סוף"
          disabled={disabled}
          className={styles.TimeInput}
          popupClassName={styles.timePickerPopup}
          changeOnScroll
          needConfirm={false}
          suffixIcon={minimalStyle && null}
        />
      </ConfigProvider>
    </div>
  );
}
