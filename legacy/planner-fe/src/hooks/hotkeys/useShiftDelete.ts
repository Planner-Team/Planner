import { useCallback, useRef, useState } from 'react';
import type { PopulatedSlot, PopulateSlot } from '../../utils/types';
import type { ShiftCell, ShiftCellTarget, ShiftOp } from './types';

type Options = {
  getCell: (target: ShiftCellTarget) => ShiftCell | null;
  removeShift: (target: ShiftCellTarget, slot: PopulateSlot) => Promise<void>;
  onApplied?: (ops: readonly ShiftOp[]) => void;
};

export function useShiftDelete({ getCell, removeShift, onApplied }: Options) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const deleteLock = useRef(false);

  const canDeleteFrom = useCallback(
    (target: ShiftCellTarget): boolean => {
      const cell = getCell(target);

      return !!(cell?.canEdit && !deleteLock.current && cell.slots.length);
    },
    [getCell],
  );

  const deleteFrom = useCallback(
    async (target: ShiftCellTarget): Promise<boolean> => {
      const cell = getCell(target);
      if (!cell?.canEdit || deleteLock.current || !cell.slots.length)
        return false;

      const slots = [...cell.slots];

      if (!slots.length) return false;

      deleteLock.current = true;
      setIsDeleting(true);
      setError(null);
      let removed = 0;

      const applied: ShiftOp[] = [];
      try {
        for (const slot of slots) {
          console.log('[delete] removing: ', slot.shift.title, slot._id);

          await removeShift(target, slot);
          applied.push({ kind: 'remove', target, shift: slot.shift });
          removed += 1;
        }
        return true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Delete failed';
        setError(
          removed
            ? `${removed} shift(s) removed before delete stopped. ${msg}`
            : msg,
        );
        return false;
      } finally {
        if (applied.length) onApplied?.(applied);
        deleteLock.current = false;
        setIsDeleting(false);
      }
    },
    [getCell, removeShift, onApplied
      
    ],
  );
  return { canDeleteFrom, deleteFrom, isDeleting, error };
}
