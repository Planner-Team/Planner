import { Shift } from '../../../utils/types';
import ShiftCard from '../ShiftCard/ShiftCard';
import SortableShiftCard from './SortableShiftCard';
import { ShiftSubType } from '../ShiftsContainerConfig/ShiftsContainerConfig';
import { Empty } from 'antd';
import styles from '../ShiftsContainerConfig/ShiftsContainerConfig.module.css';

interface ShiftContainerRenderCardsProps {
  shifts: Shift[];
  type: 'shiftConstant' | 'absence' | 'shift' | 'chore' | 'DepartmentShift';
  activeShiftTypeTab: ShiftSubType;
  isDragEnabled: boolean;
  onShiftChange: (index: number, field: keyof Shift, value: unknown) => void;
  onSave: (shift: Shift) => void;
  onDelete: (shiftId: string | undefined) => void;
  onCancelNewShift: () => void;
  updateShiftArchives: (shift: Shift | undefined, archives: boolean) => Promise<void>;
  getNewShiftData: () => Shift;
  isAddingNew: boolean;
  newShiftRef: React.RefObject<HTMLDivElement>;
}

const ShiftContainerRenderCards = ({
  shifts,
  type,
  activeShiftTypeTab,
  isDragEnabled,
  onShiftChange,
  onSave,
  onDelete,
  onCancelNewShift,
  updateShiftArchives,
  getNewShiftData,
  isAddingNew,
  newShiftRef,
}: ShiftContainerRenderCardsProps) => {
  const getCardProps = (shift: Shift, index: number) => ({
    shift,
    index,
    type,
    activeShiftTypeTab,
    onShiftChange,
    onSave,
    onDelete,
    onCancelNewShift,
    updateShiftArchives,
  });

  return (
    <div className={`${styles.cardScroll} ${type !== 'shift' ? styles.fiveCards : ''}`}>
      {shifts.map((shift, index) => {
        const props = getCardProps(shift, index);
        if (isDragEnabled) {
          return <SortableShiftCard key={shift._id?.toString()} {...props} />;
        }
        return (
          <div key={shift._id?.toString()}>
            <ShiftCard {...props} />
          </div>
        );
      })}
      <div
        ref={newShiftRef}
        data-tour={isAddingNew ? 'config-new-shift-form' : undefined}
      >
        {isAddingNew && (
          <ShiftCard {...getCardProps(getNewShiftData(), shifts.length)} />
        )}
      </div>
      {shifts.length === 0 && !isAddingNew && (
        <Empty
          description="אין מידע כרגע"
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          className={styles.noDataContainer}
        />
      )}
    </div>
  );
};

export default ShiftContainerRenderCards;