import React, { useCallback, useState } from 'react';
import { CellPosition, TableSelection } from '../../types';

type Direction = 'up' | 'down' | 'left' | 'right';

interface UseTableSelectionProps {
  rowCount: number;
  colCount: number;
}
function useTableSelect({ rowCount, colCount }: UseTableSelectionProps) {
  const [selection, setSelection] = useState<TableSelection>({
    anchor: null,
    isActive: false,
  });

  const clamp = (value: number, min: number, max: number) =>
    Math.max(min, Math.min(max, value));

  const navigate = useCallback(
    (direction: Direction) => {
      setSelection((prev) => {
        if (!prev.anchor) {
          // Start at first cell if nothing selected
          return { anchor: { rowIndex: 0, colIndex: 0 }, isActive: true };
        }

        let { rowIndex, colIndex } = prev.anchor;

        switch (direction) {
          case 'up':
            rowIndex = clamp(rowIndex - 1, 0, rowCount - 1);
            break;
          case 'down':
            rowIndex = clamp(rowIndex + 1, 0, rowCount - 1);
            break;
          case 'left':
            colIndex = clamp(colIndex + 1, 0, colCount - 1);
            break;
          case 'right':
            colIndex = clamp(colIndex - 1, 0, colCount - 1);
            break;
        }

        return { anchor: { rowIndex, colIndex }, isActive: true };
      });
    },
    [rowCount, colCount],
  );

  const select = useCallback(
    (rowIndex: number, colIndex: number) => {
      setSelection({
        anchor: {
          rowIndex: clamp(rowIndex, 0, rowCount - 1),
          colIndex: clamp(colIndex, 0, colCount - 1),
        },
        isActive: true,
      });
    },
    [rowCount, colCount],
  );

  const clear = useCallback(() => {
    setSelection({ anchor: null, isActive: false });
  }, []);

  return {
    selection,
    navigate,
    select,
    clear,
    // Quick access to current row/col
    currentRow: selection.anchor?.rowIndex ?? null,
    currentCol: selection.anchor?.colIndex ?? null,
  };
}

export type useTableSelectReturn = ReturnType<typeof useTableSelect>;

export default useTableSelect;
