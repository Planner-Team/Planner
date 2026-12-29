import React, { useEffect, useState } from 'react';
import styles from '../timeLineTable.module.css';
import { Tooltip, ConfigProvider, Popover } from 'antd';
import { PlusCircleTwoTone } from '@ant-design/icons';
import { AddShiftToWorker } from '../AddShiftToWorker/AddShiftToWorker';
import { Shift, User } from '../../../utils/types';
import { observer } from 'mobx-react';
import { useAppState } from '../../../state/appState';
import { getTextColor } from '../../../utils/getTextColor';
import { useTableSelectReturn } from '../../../hooks/hotkeys/useTableSelect';
import { useScrollIntoView } from '../../../hooks/hotkeys/useScrollIntoView';

interface Props {
  colorOfCell: string;
  rowIndex: number;
  colIndex: number;
  isSelected: boolean;
  isRowSelected?: boolean;
  isColSelected?: boolean;
  onSelect?: (rowIndex: number, colIndex: number) => void;
  result: any;
  arrayOfShifts: Shift[][];
  slots: any[];
  user: User;
  addOrDeleteOrUpdateSlotToUser: (
    shift: Shift,
    user: User,
    date: Date,
    whatShiftExistInCell?: string[],
  ) => void;
  date: Date;
  isonCallActiveToday: any;
  hotkeyController?: useTableSelectReturn;
}

export const CellInTable: React.FC<Props> = observer(
  ({
    colorOfCell,
    rowIndex,
    colIndex,
    onSelect,
    isSelected,
    isRowSelected,
    isColSelected,
    result,
    arrayOfShifts,
    slots,
    user,
    addOrDeleteOrUpdateSlotToUser,
    date,
    isonCallActiveToday,
    hotkeyController,
  }) => {
    const appState = useAppState();
    const [hydrated, setHydrated] = useState(false);
    const canEdit = appState.userInfo?.role !== 'readonly';

    const cellRef = useScrollIntoView<HTMLDivElement>(isSelected);

    // Early return AFTER all hooks are called
    if (user.isonCall && isonCallActiveToday === undefined) {
      return <div className={styles['onCall-placeholder']} />;
    }

    const plus = <PlusCircleTwoTone className={styles['cell-plus-button']} />;

    const text = (
      <p
        className={styles['cell-text']}
        style={{ color: getTextColor(colorOfCell) }}
      >
        {result.length > 35 ? result.substring(0, 35) : result}
        {canEdit &&
          (hydrated ? (
            <Popover
              overlayInnerStyle={{ borderRadius: 8 }}
              content={
                <AddShiftToWorker
                  arrayOfShifts={arrayOfShifts}
                  slots={slots}
                  user={user}
                  addOrDeleteOrUpdateSlotToUser={addOrDeleteOrUpdateSlotToUser}
                  date={date}
                />
              }
            >
              {plus}
            </Popover>
          ) : (
            plus
          ))}
      </p>
    );

    return (
      <div
        className={`${styles['cell-container-shift']} ${
          isRowSelected ? styles['cell-row-selected'] : ''
        } ${isColSelected ? styles['cell-col-selected'] : ''} ${
          isSelected ? styles['cell-focused'] : ''
        }`}
        style={{ backgroundColor: colorOfCell }}
        onMouseEnter={hydrated ? undefined : () => setHydrated(true)}
        onClick={(e) => {
          e.currentTarget
            .closest<HTMLElement>('[data-shift-table]')
            ?.focus({ preventScroll: true });
          onSelect?.(rowIndex, colIndex);
        }}
        ref={cellRef}
      >
        {hydrated ? (
          <Tooltip
            title={result}
            color="#f7f9fb"
            overlayInnerStyle={{
              color: '#334155',
              borderRadius: 5,
              border: '1px solid #00000034',
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
            }}
          >
            {text}
          </Tooltip>
        ) : text}
      </div>
    );
  },
);
