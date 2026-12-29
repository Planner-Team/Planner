import React, { useState, useRef, useEffect } from 'react';
import styles from './TimePicker.module.css';

const generateTimeOptions = (
  stepMinutes: number = 30,
  hour: number = 0,
  min: number = 0,
): string[] => {
  const options: string[] = [];

  for (hour; hour < 24; hour++) {
    for (min; min < 60; min += stepMinutes) {
      const formatted: string = `${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
      options.push(formatted);
    }
    min = 0;
  }
  return options;
};

interface Props {
  value?: string;
  start?: string;
  onChange?: (value: string) => void;
}

const TimePicker: React.FC<Props> = ({
  value = '',
  start = '00:00',
  onChange,
}) => {
  const [h, m] = start.split(':').map(Number);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLUListElement>(null);
  const options = generateTimeOptions(30, h, m);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div>
      <div className={styles['timepicker-container']}>
        <input
          type="text"
          className={styles['timepicker-input']}
          placeholder="hh:mm"
          value={value}
          onFocus={() => setOpen(true)}
          onChange={(e) => onChange?.(e.target.value)}
        />
      </div>
      {open && (
        <ul ref={ref} className={styles['timepicker-dropdown']}>
          {options.map((option) => (
            <li
              key={option}
              className={`${styles['timepicker-option']} ${option === value ? styles['selected'] : ''}`}
              onClick={() => {
                onChange?.(option);
                setOpen(false);
              }}
            >
              {option}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default TimePicker;
