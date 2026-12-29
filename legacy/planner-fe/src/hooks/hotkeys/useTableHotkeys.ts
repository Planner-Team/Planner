import { useMemo } from 'react';
import {
  ShortcutCommand,
  useShortcutBindings,
  type ShortcutCommands,
} from './useShortcutBindings';
import { type TableAction } from '../../types';
import { tableBindings } from './types';
import { deleteShift } from '../../services/apiService';

export type Direction = 'up' | 'down' | 'left' | 'right';

type Options = {
  navigate: (direction: Direction) => void;
  isSelectionActive: boolean;
  copyShift: ShortcutCommand;
  pasteShift: ShortcutCommand;
  deleteShift: ShortcutCommand;
  cutShift: ShortcutCommand;
  undo: ShortcutCommand;
  redo: ShortcutCommand;
  suspended?: boolean;
  scopes?: string | string[];
};

export function useTableHotkeys({
  navigate,
  copyShift,
  pasteShift,
  deleteShift,
  cutShift,
  undo,
  redo,
  isSelectionActive,
  suspended = false,
  scopes,
}: Options) {
  const commands = useMemo<ShortcutCommands<TableAction>>(
    () => ({
      moveUp: {
        execute: () => navigate('up'),
        allowRepeat: true,
      },
      moveDown: {
        execute: () => navigate('down'),
        allowRepeat: true,
      },
      moveLeft: {
        execute: () => navigate('left'),
        allowRepeat: true,
      },
      moveRight: {
        execute: () => navigate('right'),
        allowRepeat: true,
      },
      pasteShift,

      copyShift,

      deleteShift,

      cutShift,

      undo,

      redo,
    }),
    [navigate, copyShift, pasteShift, deleteShift, undo, redo],
  );

  return useShortcutBindings<TableAction>(tableBindings, commands, {
    enabled: isSelectionActive && !suspended,
    scopes,
  });
}
