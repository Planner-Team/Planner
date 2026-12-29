import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Shift } from '../../../utils/types';
import ShiftCard from '../ShiftCard/ShiftCard';
import { ShiftSubType } from './ShiftsContainerConfig';

interface SortableShiftCardProps {
  shift: Shift;
  index: number;
  type: string;
  onShiftChange: (index: number, field: keyof Shift, value: unknown) => void;
  onSave: (shift: Shift) => void;
  onDelete: (shiftId: string | undefined) => void;
  onCancelNewShift: () => void;
  updateShiftArchives: (shift: Shift | undefined, archives: boolean) => Promise<void>;
  activeShiftTypeTab: ShiftSubType;
}

const SortableShiftCard: React.FC<SortableShiftCardProps> = (props) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: props.shift._id?.toString() || '' });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 1000 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes}>
      <ShiftCard
        shift={props.shift}
        index={props.index}
        type={props.type}
        onShiftChange={props.onShiftChange}
        onSave={props.onSave}
        onDelete={props.onDelete}
        onCancelNewShift={props.onCancelNewShift}
        updateShiftArchives={props.updateShiftArchives}
        activeShiftTypeTab={props.activeShiftTypeTab}
        sortableListeners={listeners}
      />
    </div>
  );
};

export default SortableShiftCard;