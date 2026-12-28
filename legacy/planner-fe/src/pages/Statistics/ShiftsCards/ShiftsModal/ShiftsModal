import { useMemo } from 'react';
import { Modal } from 'antd';
import { format, getDay } from 'date-fns';
import { getTextColor } from '../../../../utils/getTextColor';
import { useAppState } from '../../../../state/appState';
import styles from './ShiftsModal.module.css';

interface Props {
  open: boolean;
  shift: any;
  filteredSlots: any[];
  onClose: () => void;
}

const dayNames = [
  'יום ראשון',
  'יום שני',
  'יום שלישי',
  'יום רביעי',
  'יום חמישי',
  'יום שישי',
  'יום שבת',
];

const dayMap: { [key: string]: number } = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
};

const ShiftsModal = ({ open, shift, filteredSlots, onClose }: Props) => {
  const appState = useAppState();
  const bg = shift?.color || '#3b82f6';
  const textColor = getTextColor(bg);

  const staffing = shift?.staffing ?? 0;

  const shiftSlots = useMemo(
    () =>
      (filteredSlots ?? []).filter(
        (slot: any) => slot.shift?._id === shift?._id,
      ),
    [filteredSlots, shift?._id],
  );

  const rows = useMemo(() => {
    const activeDays = (shift?.daysOfWeek ?? []) as string[];
    const dateRange = appState.dateRange ?? [];

    const slotsByDay = new Map<string, number>();
    shiftSlots.forEach((slot: any) => {
      const key = format(new Date(slot.date), 'dd/MM/yyyy');
      const count = slot.users?.length ?? 0;
      slotsByDay.set(key, (slotsByDay.get(key) ?? 0) + count);
    });

    const result: { key: string; dayName: string; actual: number }[] = [];

    dateRange.forEach((date: any) => {
      const d = new Date(date);
      const dayNum = getDay(d);
      const dayKey = Object.keys(dayMap).find((k) => dayMap[k] === dayNum);

      if (dayKey && activeDays.includes(dayKey)) {
        const key = format(d, 'dd/MM/yyyy');
        result.push({
          key,
          dayName: dayNames[dayNum],
          actual: slotsByDay.get(key) ?? 0,
        });
      }
    });

    return result.sort((a, b) => (a.key > b.key ? 1 : -1));
  }, [shiftSlots, shift?.daysOfWeek, appState.dateRange]);

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      closable={false}
      centered
      width={420}
      styles={{
        content: { padding: 0, borderRadius: 8, overflow: 'hidden' },
        body: { padding: 0 },
      }}
    >
      <div
        className={styles.modalHeader}
        style={{ backgroundColor: bg, color: textColor }}
      >
        <span className={styles.modalTitle}>{shift?.title}</span>
      </div>

      <div className={styles.modalContent}>
        {rows.length === 0 ? (
          <div className={styles.emptyModal}>אין משמרות בטווח</div>
        ) : (
          rows.map((row, idx) => {
            const diff = row.actual - staffing;
            const statusClass =
              diff < 0
                ? styles.statusLow
                : diff > 0
                  ? styles.statusHigh
                  : styles.statusExact;

            return (
              <div key={row.key} className={styles.modalRow}>
                <span className={styles.rowDay}>
                  {row.dayName} - {row.key.slice(0, 5)}
                </span>
                <span className={`${styles.actualNumber} ${statusClass}`}>
                  {row.actual}/{staffing}
                </span>
              </div>
            );
          })
        )}
      </div>
    </Modal>
  );
};

export default ShiftsModal;