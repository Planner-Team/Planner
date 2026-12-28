import type { ShortcutBindings } from './hooks/hotkeys/useShortcutBindings';
import { ReactElement } from 'react';
import { IconworkProps } from 'react-icons/lib';

declare module '*.mp4' {
  const value: string;
  export = value;
}

declare module 'xlsx-syle' {
  import * as XLSX from 'xlsx-style';
  export default XLSX;
}
export interface CellPosition {
  rowIndex: number;
  colIndex: number;
}
export interface TableSelection {
  anchor: CellPosition | null;
  isActive: boolean;
}

export type TableAction =
  | 'moveUp'
  | 'moveDown'
  | 'moveLeft'
  | 'moveRight'
  | 'copyShift'
  | 'pasteShift'
  | 'deleteShift'
  | 'cutShift'
  | 'undo'
  | 'redo';

declare module "react-icons/lib" {
  export type IconType = (props: IconworkProps) => ReactElement| null;
}
