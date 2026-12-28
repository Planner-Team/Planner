import { getElementColor } from '../../../utils/getTextColor';
import styles from './DayCheckboxConfig.module.css';

interface DayCheckboxesProps {
  days: string[];
  onDayChange: (days: string[]) => void;
  isEditable?: boolean;
  backgroundColor: string;
  textColor?: string;
  hasError?: boolean;
}

interface DaysOfWeek {
  [index: string]: string;
  sunday: string;
  monday: string;
  tuesday: string;
  wednesday: string;
  thursday: string;
  friday: string;
  saturday: string;
}

const daysOfWeek: DaysOfWeek = {
  sunday: 'א',
  monday: 'ב',
  tuesday: 'ג',
  wednesday: 'ד',
  thursday: 'ה',
  friday: 'ו',
  saturday: 'ש',
};

const dayOrder = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

export default function DayCheckboxConfig({
  days,
  onDayChange,
  isEditable = false,
  backgroundColor,
  textColor,
  hasError,
}: DayCheckboxesProps) {
  const handleDayClick = (day: string) => {
    if (!isEditable) return;
    const updateDays = days.includes(day)
      ? days.filter((d) => d !== day)
      : [...days, day];
    onDayChange(updateDays);
  };

  return (
    <div className={`${styles.daysContainer} ${hasError ? styles.errorContainer : ''}`}>
      {dayOrder.map((day) => {
        const isSelected = days.includes(day);
        return (
          <div
            key={day}
            onClick={() => handleDayClick(day)}
            className={isEditable ? styles.dayPill : styles.dayPillCompact}
            style={{
              backgroundColor: isSelected ? getElementColor(backgroundColor) : '#f3f4f6',
              color: isSelected ? textColor : '#d1d5db',
              borderColor: isSelected ? `${backgroundColor}` : '#e5e7eb',
            }}
          >
            {daysOfWeek[day]}
          </div>
        );
      })}
    </div>
  );
}