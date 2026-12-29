import { TableAction } from '../../types';
import {
  PopulateShift,
  PopulateSlot,
  Shift,
  Slot,
  Team,
  User,
} from '../../utils/types';
import { ShortcutBindings } from './useShortcutBindings';

export const tableBindings = {
  up: 'moveUp',
  down: 'moveDown',
  left: 'moveLeft',
  right: 'moveRight',
  'ctrl+c': 'copyShift',
  'ctrl+v': 'pasteShift',
  'ctrl+x': 'cutShift',
  delete: 'deleteShift',
  backspace: 'deleteShift',
  'ctrl+z': 'undo',
  'ctrl+y': 'redo',
  'ctrl+shift+z': 'redo',
} satisfies ShortcutBindings<TableAction>;

export type ShiftCell = {
  teamId: Team['_id'];
  slots: readonly PopulateSlot[];
  //TODO: change canAssgin to be mandatory and replace availableShiftIds
  availableShiftIds?: Shift['_id'][];
  canAssign: (shift: AnyShift) => boolean;
  canEdit: boolean;
};

export type SlotShift = PopulateSlot['shift'];

export type ShiftCellTarget = {
  userId: User['_id'];
  startTime?: Shift['startTime'];
  endTime?: Shift['endTime'];
  date: Slot['date'];
};

export type ShiftCellSnapshot = {
  teamId: Team['_id'];
  shifts: readonly SlotShift[];
};
export type AnyShift = Shift | SlotShift;

export type ShiftOp = {
  kind: 'add' | 'remove';
  target: ShiftCellTarget;
  shift: AnyShift;
};

export type ShiftHistoryOptions = {
  getCell: (target: ShiftCellTarget) => ShiftCell | null;
  addShift: (target: ShiftCellTarget, shift: AnyShift) => Promise<void>;
  removeShift: (target: ShiftCellTarget, slot: PopulateSlot) => Promise<void>;
};
