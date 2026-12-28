import { Form, DatePicker, ConfigProvider, TimePicker, Select } from 'antd';
import Textarea from '../../../pages/TeamPlan/AddSlot/Textarea/Textarea';
import { ReactComponent as CustomCalendarIcon } from '../../../media/addSlotModal/calendar.svg';
import styles from "../VacationModal/vacationModal.module.css"
import heIL from "antd/locale/he_IL"
import dayjs, { Dayjs } from 'dayjs';
import "dayjs/locale/he"
import { useState } from 'react';
dayjs.locale("he")

interface NewRequestFormProps {
  title: string;
  setTitle: (value: string) => void;
  description: string;
  setDescription: (value: string) => void;
  startDateValue: Dayjs | null;
  setStartDateValue: (value: Dayjs | null) => void;
  setStartDate: (value: Date | null) => void;
  endDateValue: Dayjs | null;
  setEndDateValue: (value: Dayjs | null) => void;
  setEndDate: (value: Date | null) => void;
  startTime: Dayjs | null;
  setStartTime: (value: Dayjs | null) => void;
  endTime: Dayjs | null;
  setEndTime: (value: Dayjs | null) => void;
  disabledDates: any[];
  vacationTypes: string[];
}

 const NewRequestForm: React.FC<NewRequestFormProps> = ({
  title,
  setTitle,
  description,
  setDescription,
  startDateValue,
  setStartDateValue,
  setStartDate,
  endDateValue,
  setEndDateValue,
  setEndDate,
  startTime,
  setStartTime,
  endTime,
  setEndTime,
  disabledDates,
  vacationTypes,
}) => {
  const [endDateOpen, setEndDateOpen] = useState(false);

  const disabledStartDate = (current: Dayjs) => {
    if (current.isBefore(dayjs().startOf('day'), 'day')) return true;
    if (endDateValue && current.isAfter(endDateValue, 'day')) return true;
    return disabledDates.some((disabled) => current.isSame(disabled, 'day'));
  };

  const disabledEndDate = (current: Dayjs) => {
    if (current.isBefore(dayjs().startOf('day'), 'day')) return true;
    if (startDateValue && current.isBefore(startDateValue, 'day')) return true;
    return disabledDates.some((disabled) => current.isSame(disabled, 'day'));
  };

  return (
    <>
      <Form.Item style={{ marginTop: '12px', width: '100%' }}>
        <div className={styles['form-field']}>
          <span className={styles['field-label']}>סוג החופשה:</span>
          <Select
            placeholder="בחר סוג חופשה"
            value={title || undefined}
            onChange={(value) => setTitle(value)}
            className={styles['select-input']}
            options={vacationTypes.map((type) => ({ value: type, label: type }))}
          />
        </div>
      </Form.Item>

      <Form.Item style={{ marginTop: '20px', width: '100%' }}>
        <div className={styles['form-field']}>
          <span className={styles['field-label']}>סיבה/הערות:</span>
          <Textarea
            placeholder="רשום את הסיבה או הערות נוספות"
            style={{
              wrap: { width: '100%' },
              area: { width: '100%', maxHeight: '80px', backgroundColor: '#ffffff', borderColor: '#d9d9d9' },
              span: { width: '100%' },
            }}
            value={description}
            onChange={(value) => setDescription(value)}
          />
        </div>
      </Form.Item>

      <Form.Item style={{ marginTop: '20px', width: '100%' }}>
        <div className={styles['form-field']}>
          <CustomCalendarIcon style={{ width: '20px', height: '20px', marginLeft: '8px', flexShrink: 0, color: 'var(--selected)' }} />
          <span className={styles['field-label']}>בחירת תאריכים:</span>
        </div>
        <div className={styles['dates-row']}>
          <div className={styles['date-picker-wrapper']}>
            <span className={styles['date-label']}>תאריך התחלה:</span>
            <ConfigProvider locale={heIL} direction='rtl'>
              <DatePicker
                value={startDateValue}
                onChange={(date) => { 
                  setStartDateValue(date); 
                  setStartDate(date?.toDate() || null);
                  if (date) {
                    setEndDateOpen(true);
                  }
                }}
                disabledDate={disabledStartDate}
                className={styles['date-picker']}
                placeholder="בחר תאריך"
              />
            </ConfigProvider>
          </div>
          <div className={styles['date-picker-wrapper']}>
            <span className={styles['date-label']}>תאריך סיום:</span>
            <ConfigProvider locale={heIL} direction='rtl'>
              <DatePicker
                value={endDateValue}
                onChange={(date) => { 
                  setEndDateValue(date); 
                  setEndDate(date?.toDate() || null);
                  if (!date) {
                    setEndDateOpen(false);
                  }
                }}
                disabledDate={disabledEndDate}
                open={endDateOpen}
                onOpenChange={setEndDateOpen}
                className={styles['date-picker']}
                placeholder="בחר תאריך"
              />
            </ConfigProvider>
          </div>
        </div>
      </Form.Item>

      {title === 'אחר' && (
        <Form.Item style={{ marginTop: '20px', width: '100%' }}>
          <div className={styles['time-row']}>
            <div className={styles['time-picker-wrapper']}>
              <span className={styles['time-label']}>שעת התחלה:</span>
              <TimePicker 
                value={startTime} 
                onChange={(time) => setStartTime(time)} 
                format="HH:mm" 
                className={styles['time-picker-input']} 
                placeholder="בחר שעה" 
              />
            </div>
            <div className={styles['time-picker-wrapper']}>
              <span className={styles['time-label']}>שעת סיום:</span>
              <TimePicker 
                value={endTime} 
                onChange={(time) => setEndTime(time)} 
                format="HH:mm" 
                className={styles['time-picker-input']} 
                placeholder="בחר שעה" 
              />
            </div>
          </div>
        </Form.Item>
      )}
    </>
  );
};
export default NewRequestForm