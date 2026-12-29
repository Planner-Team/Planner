import React, { useMemo } from 'react';
import styles from '../../timeLineTable.module.css';
import { PopulateSlot, Shift, User } from '../../../../utils/types';
import { Tooltip } from 'antd';
import { CellInTable } from '../../CellInTable/CellInTable';
import { useTableSelectReturn } from '../../../../hooks/hotkeys/useTableSelect';

interface Props {
  user: User;
  rowIndex: number;
  onCellClick?: (rowIndex, colIndex?: any) => void; //temp implementation
  slotsPerUser: PopulateSlot[];
  popoverContent: Shift[][];
  addOrDeleteOrUpdateSlotToUser: (
    shift: Shift,
    user: User,
    date: Date,
    whatShiftExistInCell?: string[],
  ) => void;
  checkIfTeamLeadExists: any[];
  displayAmountOfDays: Date[];
  hotkeyController?: useTableSelectReturn;
}

const selectedColForRow = (props: Readonly<Props>): number | null => {
  const controller = props.hotkeyController;
  if (
    !controller?.selection.isActive ||
    controller.currentRow !== props.rowIndex
  ) {
    return null;
  }
  return controller.currentCol;
};

// column index of the selected cell (highlighted across every row), or null
const activeCol = (props: Readonly<Props>): number | null => {
  const controller = props.hotkeyController;
  if (!controller?.selection.isActive) return null;
  return controller.currentCol;
};

// whether this row is the row of the selected cell
const isRowSelected = (props: Readonly<Props>): boolean => {
  const controller = props.hotkeyController;
  return (
    !!controller?.selection.isActive &&
    controller.currentRow === props.rowIndex
  );
};

const isRowColIndexSame = (prev: Readonly<Props>, next: Readonly<Props>) => {
  return (
    prev.rowIndex == next.rowIndex &&
    selectedColForRow(prev) === selectedColForRow(next) &&
    activeCol(prev) === activeCol(next) &&
    isRowSelected(prev) === isRowSelected(next)
  );
};

/*
 * The parent rebuilds these values on every data change, so reference equality
 * is the correct (and cheap) signal. Comparing only the slot count — as this
 * used to — kept the previous team's rows on screen after a team switch
 * whenever the slot counts happened to match.
 */
const areSlotsPerUserEqual = (prev: Readonly<Props>, next: Readonly<Props>) => {
  return prev.slotsPerUser === next.slotsPerUser;
};

const customComperator = (prev: Readonly<Props>, next: Readonly<Props>) => {
  return (
    prev.user === next.user &&
    prev.displayAmountOfDays === next.displayAmountOfDays &&
    prev.popoverContent === next.popoverContent &&
    areSlotsPerUserEqual(prev, next) &&
    isRowColIndexSame(prev, next)
  );
};

function Row(props: Props) {
  const cells = useMemo(
    () =>
      (props.displayAmountOfDays ?? []).map((date) => {
        let stringOfArray: string[] = [];
        let slotsArrayForCell: any = [];
        let colorOfCell: string = 'white';
        let temporaryColor: string = 'white';
        let checkonCallDate;

        if (props.user.isonCall) {
          checkonCallDate = props.user.activeDates[0].date.find(
            (activeDate) => {
              const convertActiveDate = new Date(activeDate);
              convertActiveDate.setHours(0, 0, 0, 0);
              date.setHours(0, 0, 0, 0);
              return date.getTime() === convertActiveDate.getTime();
            },
          );
        }

        props.slotsPerUser?.map((slot) => {
          const newDate = new Date(slot.date);
          if (newDate.getDate() === date.getDate()) {
            if (colorOfCell === 'white') {
              if (slot.shift.type === 'shift') {
                colorOfCell = slot?.shift?.color;
              } else {
                temporaryColor = slot?.shift?.color;
              }
            }
            stringOfArray.push(slot?.shift?.title);
            slotsArrayForCell.push(slot);
          }
        });

        if (colorOfCell === 'white') {
          colorOfCell = temporaryColor;
        }

        return {
          date,
          colorOfCell,
          result: stringOfArray.join('+'),
          slots: slotsArrayForCell,
          isonCallActiveToday: checkonCallDate,
        };
      }),
    [props.displayAmountOfDays, props.slotsPerUser, props.user],
  );

  const selectedCol = selectedColForRow(props);

  return (
    <>
      {props.user.role === 'teamLead' &&
      !(
        props.checkIfTeamLeadExists?.filter(
          (item) => item === props.user.teamViewPermissions[0],
        ).length > 1
      ) ? (
        <div className={styles['team-separator']} />
      ) : (
        <></>
      )}
      <div className={styles['row-container']}>
        {props.user.isonCall ? (
          <div
            className={`${styles['onCall-cell']} ${
              isRowSelected(props) ? styles['cell-row-selected'] : ''
            }`}
          >
            {props.user.name.length > 14 ? (
              <Tooltip
                title={props.user.name}
                color="#f7f9fb"
                overlayInnerStyle={{
                  color: '#334155',
                  borderRadius: 5,
                  border: '1px solid #00000034',
                  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
                }}
              >
                {props.user.name?.substring(0, 14) + '...'}
              </Tooltip>
            ) : (
              <>{props.user?.name}</>
            )}
          </div>
        ) : (
          <div
            className={`${styles['user-cell']} ${
              props.user.role === 'teamLead'
                ? styles['user-cell--team-lead']
                : ''
            } ${isRowSelected(props) ? styles['cell-row-selected'] : ''}`}
          >
            {props.user.name.length > 14 ? (
              <Tooltip
                title={props.user.name}
                color="#f7f9fb"
                overlayInnerStyle={{
                  color: '#334155',
                  borderRadius: 5,
                  border: '1px solid #00000034',
                  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
                }}
              >
                {props.user.name?.substring(0, 14) + '...'}
              </Tooltip>
            ) : (
              <>{props.user?.name}</>
            )}
          </div>
        )}

        {cells.map((cell, index) => (
          <CellInTable
            key={`${props.rowIndex}-${index}`}
            colorOfCell={cell.colorOfCell}
            rowIndex={props.rowIndex}
            colIndex={index}
            onSelect={props.onCellClick}
            result={cell.result}
            arrayOfShifts={props.popoverContent}
            isSelected={selectedCol === index}
            isRowSelected={isRowSelected(props)}
            isColSelected={activeCol(props) === index}
            slots={cell.slots}
            user={props.user}
            addOrDeleteOrUpdateSlotToUser={props.addOrDeleteOrUpdateSlotToUser}
            date={cell.date}
            isonCallActiveToday={cell.isonCallActiveToday}
          />
        ))}
      </div>
    </>
  );
}

export const RowInTable = React.memo(Row, customComperator);
