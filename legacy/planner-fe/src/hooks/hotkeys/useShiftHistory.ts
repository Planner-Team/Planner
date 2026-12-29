import { useCallback, useReducer, useRef, useState } from 'react';
import type {
  AnyShift,
  ShiftHistoryOptions,
  ShiftOp,
  SlotShift,
} from './types';
import { Shift } from '../../utils/types';

const MAX_ENTRIES = 20;

type Entry = { ops: readonly ShiftOp[] };
type OpResult = 'applied' | 'noop' | 'blocked';
type Direction = 'undo' | 'redo';

const idOf = (shift: AnyShift) => shift._id?.toString();
const invert = (op: ShiftOp): ShiftOp => ({
  ...op,
  kind: op.kind === 'add' ? 'remove' : 'add',
});

export function useShiftHistory(options: ShiftHistoryOptions) {
  const latest = useRef(options);
  latest.current = options;

  const undoStack = useRef<Entry[]>([]);
  const redoStack = useRef<Entry[]>([]);
  const generation = useRef(0);
  const busy = useRef(false);

  const [, rereder] = useReducer((n: number) => n + 1, 0);
  const [isBusy, setIsBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const record = useCallback((ops: readonly ShiftOp[]) => {
    if (!ops.length) return;
    undoStack.current.push({ ops });
    if (undoStack.current.length > MAX_ENTRIES) undoStack.current.shift();
    redoStack.current = [];
    generation.current += 1;
    rereder();
  }, []);
  const clear = useCallback((ops: readonly ShiftOp[]) => {
    undoStack.current = [];
    redoStack.current = [];
    setMessage(null);
    rereder();
  }, []);

  const applyOp = useCallback(async (op: ShiftOp): Promise<OpResult> => {
    const { getCell, addShift, removeShift } = latest.current;
    const cell = getCell(op.target);
    if (!cell || !cell.canEdit) return 'blocked';

    const slot = cell.slots.find((s) => idOf(s.shift) === idOf(op.shift));

    if (op.kind === 'add') {
      if (slot) return 'noop';
      if (!cell.canAssign(op.shift)) return 'blocked';
      await addShift(op.target, op.shift);
    } else {
      if (!slot) return 'noop';
      await removeShift(op.target, slot);
    }
    return 'applied';
  }, []);

  const step = useCallback(
    async (direction: Direction): Promise<boolean> => {
      if (busy.current) return false;
      const from = direction === 'undo' ? undoStack : redoStack;
      const entry = from.current.at(-1);
      if (!entry) return false;

      const offscreen = entry.ops.find(
        (op) => latest.current.getCell(op.target) === null,
      );
      if (offscreen) {
        setMessage(
          `This change is on ${offscreen.target.date}, which isn't currently shown. ` +
            `Go back to that date range to ${direction} it.`,
        );
        return false;
      }

      busy.current = true;
      setIsBusy(true);
      setMessage(null);
      from.current = from.current.slice(0, -1);
      const resumeIndex = from.current.length;
      const startGeneration = generation.current;

      const steps =
        direction === 'undo' ? [...entry.ops].reverse().map(invert) : entry.ops;

      let done = 0;
      let blocked = 0;
      let error: string | null = null;

      try {
        for (const op of steps) {
          if ((await applyOp(op)) === 'blocked') blocked += 1;
          done += 1;
        }
      } catch (cause) {
        error = cause instanceof Error ? cause.message : `${direction} failed`;
      }

      const n = entry.ops.length;
      const moved =
        direction === 'undo'
          ? entry.ops.slice(n - done)
          : entry.ops.slice(0, done);
      const left =
        direction === 'undo'
          ? entry.ops.slice(0, n - done)
          : entry.ops.slice(done);
      const interrupted = generation.current !== startGeneration;

      if (direction === 'undo') {
        if (left.length)
          undoStack.current.splice(resumeIndex, 0, { ops: left });
        if (moved.length && !interrupted)
          redoStack.current.push({ ops: moved });
      } else {
        if (moved.length) undoStack.current.push({ ops: moved });
        if (left.length && !interrupted) redoStack.current.push({ ops: left });
      }
      if (error) {
        setMessage(
          done
            ? `${direction === 'undo' ? 'Undo' : 'Redo'} stopped after ${done} of ${n} changes: ${error}`
            : error,
        );
      } else if (blocked) {
        setMessage(`${blocked} change(s) no longer apply and were skipped.`);
      }

      busy.current = false;
      setIsBusy(false);
      rereder();
      return error === null;
    },
    [applyOp],
  );

  const undo = useCallback(() => step('undo'), [step]);
  const redo = useCallback(() => step('redo'), [step]);
  const canUndo = useCallback(
    () => !busy.current && undoStack.current.length > 0,
    [],
  );
  const canRedo = useCallback(
    () => !busy.current && redoStack.current.length > 0,
    [],
  );

  return { record, clear, undo, redo, canUndo, canRedo, isBusy, message };
}
