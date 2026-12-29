import { useCallback, useRef, useState } from 'react';
import type {
  ShiftCell,
  ShiftCellSnapshot,
  ShiftCellTarget,
  ShiftOp,
  SlotShift,
} from './types';

type ShiftCellClipboardOptions = {
  getCell: (target: ShiftCellTarget) => ShiftCell | null;
  addShift: (target: ShiftCellTarget, shift: SlotShift) => Promise<void>;
  onApplied?: (ops: readonly ShiftOp[]) => void;
};

export function useShiftClipboard({
  getCell,
  addShift,
  onApplied,
}: ShiftCellClipboardOptions) {
  const [copied, setCopied] = useState<ShiftCellSnapshot | null>(null);
  const [isPasting, setIsPasting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pasteLock = useRef(false);

  const canCopyFrom = useCallback(
    (target: ShiftCellTarget): boolean => {
      const cell = getCell(target);

      return !!(
        cell?.slots.length &&
        cell.slots.every((slot) => {
          slot.shift._id;
        }) != null
      );
    },
    [getCell],
  );

  const copyFrom = useCallback(
    (target: ShiftCellTarget): boolean => {
      const cell = getCell(target);

      if (!cell?.slots.length) return false;

      const byId = new Map<string, SlotShift>();

      for (const slot of cell.slots) {
        const shiftId = slot.shift._id;
        if (!shiftId) {
          setError('A source shift has no ID');
          return false;
        }
        byId.set(shiftId.toString(), slot.shift);
      }
      setCopied({
        teamId: cell.teamId,
        shifts: [...byId.values()],
      });
      setError(null);
      return true;
    },
    [getCell],
  );

  const getPasteBlockReason = useCallback(
    (target: ShiftCellTarget): string | null => {
      if (!copied) return 'Copy cell first';

      if (isPasting || pasteLock.current) return 'Pasting in progress';

      const cell = getCell(target);
      if (!cell) return 'Destination cell not found';
      if (!cell.canEdit) return 'You cannot edit this cell';

      if (cell.teamId !== copied.teamId)
        return 'You can only paste within the same team';
      if (copied.shifts.some((shift) => !cell.canAssign(shift)))
        return 'Some shifts cannot be assigned on this day';
      return null;
    },
    [copied, getCell, isPasting],
  );

  const canPasteInto = useCallback(
    (target: ShiftCellTarget): boolean => getPasteBlockReason(target) === null,

    [getPasteBlockReason],
  );

  const pasteInto = useCallback(
    async (target: ShiftCellTarget): Promise<boolean> => {
      const reason = getPasteBlockReason(target);
      if (reason || !copied) {
        setError(reason ?? 'Copy a cell first');
        return false;
      }
      pasteLock.current = true;
      setIsPasting(true);
      setError(null);

      let added = 0;

      const applied: ShiftOp[] = [];

      try {
        for (const shift of copied.shifts) {
          const dest = getCell(target);
          if (
            !dest ||
            !dest.canEdit ||
            dest.teamId !== copied.teamId ||
            !dest.canAssign(shift)
          ) {
            throw new Error('Destination availability changed');
          }
          const shiftId = shift._id?.toString();
          const alreadyAssigned = dest.slots.some(
            (slot) => slot.shift._id?.toString() === shiftId,
          );

          if (alreadyAssigned) continue;
          await addShift(target, shift);
          applied.push({ kind: 'add', target, shift });
          added += 1;
        }
        return true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Paste failed';
        setError(added ? `${added} shifts before paste stopped. ${msg}` : msg);
        return false;
      } finally {
        if (applied.length) onApplied?.(applied);
        pasteLock.current = false;
        setIsPasting(false);
      }
    },
    [copied, getCell, addShift, getPasteBlockReason, onApplied],
  );
  return {
    copyFrom,
    canCopyFrom,
    pasteInto,
    canPasteInto,
    getPasteBlockReason,
    isPasting,
    error,
  };
}
