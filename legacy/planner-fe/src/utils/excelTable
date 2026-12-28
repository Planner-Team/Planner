import { addWeeks, endOfWeek, startOfWeek } from 'date-fns';
import { Workbook } from 'exceljs';
import { getAllTeamSlots } from '../services/apiService';
import { useAppState } from '../state/appState';
import { IInterTeamTablePopulate, PopulatedSlot, Shift, Team } from './types';

interface Table {
  tableName: string;
  shifts: Shift[];
}
interface tableS {
  group: string;
  shift: string;
  color: string;
  teamName: string;
  _id: string;
}
const generateExcel = async (appState, list, allSlot) => {
  const wb = new Workbook();
  const sheets = list.map((table) => {
    const ws = wb.addWorksheet(table.tableName);
    const days = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];

    const dateOptions: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    };

    const formatter = new Intl.DateTimeFormat('en-US', dateOptions);

    const start = startOfWeek(appState.selectedDate);
    const end = endOfWeek(addWeeks(appState.selectedDate, 1));

    const datesInRange: string[] = [];
    let currentDate = new Date(start);

    while (currentDate <= end) {
      datesInRange.push(formatter.format(currentDate));
      currentDate.setDate(currentDate.getDate() + 1);
    }

    const reversedDates = datesInRange.slice().reverse();

    const firstRow: string[] = [];
    reversedDates.forEach((date) => {
      const dateObject = new Date(date);
      firstRow.push(date + ' \n ' + days[dateObject.getDay()]);
    });
    const header: string[] = [];
    header.push(`${table.tableName}`);

    firstRow.push('קיבוץ משמרת', 'שם משמרת');

    ws.addRow(header);

    ws.addRow(firstRow);
    ws.mergeCells(1, 1, 1, firstRow.length);
    for (let i = 1; i <= firstRow.length; i++) {
      ws.getCell(2, i).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'dbdbdb' },
      };
    }

    function findLastSameGroup(table, inToStart) {
      for (let i = inToStart; i > 0; i--) {
        if (table.shifts[i].group !== table.shifts[i - 1].group) {
          return i;
        }
      }
      return table.shifts.length - 1;
    }
    function findFirstDifferentGroup(shifts, index) {
      for (let i = index; i > 0; i--) {
        if (shifts[i].group !== shifts[i - 1].group) {
          return i;
        }
      }
      return 0;
    }

    for (let i = 0; i < table.shifts.length; i++) {
      const row = Array(firstRow.length).fill('');
      const shift = table.shifts[i];
      const color = shift.color.replace(/^#/, '');

      for (let i = 0; i < reversedDates.length; i++) {
        const isSlot = allSlot.find(
          (slot) =>
            slot &&
            new Date(slot.date).getTime() ===
              new Date(reversedDates[i]).getTime() &&
            slot.shift?._id === shift?._id,
        );

        const arrayOfNames = isSlot && isSlot.users.map((user) => user.name);

        row[i] = isSlot ? arrayOfNames.join(', ') : '';
      }

      const lastIndex = findLastSameGroup(table, i);

      row[firstRow.length - 2] = shift.shift + ' / ' + shift.teamName;
      row[firstRow.length - 1] = shift.group;

      ws.addRow(row);

      for (let j = firstRow.length - 1; j < firstRow.length + 1; j++) {
        ws.getCell(i + 3, j).style = {
          fill: {
            type: 'pattern',
            pattern: 'solid',
            fgColor: {
              argb: j !== firstRow.length ? color : 'EEEd',
            },
          },
          border: {
            top: { style: 'thin', color: { argb: '000000' } },
            bottom: { style: 'thin', color: { argb: '000000' } },
            left: { style: 'thin', color: { argb: '000000' } },
            right: { style: 'thin', color: { argb: '000000' } },
          },
        };
      }

      const result = findFirstDifferentGroup(table.shifts, lastIndex - 1);

      if (table.shifts.length - 1 === i) {
        try {
          ws.mergeCells(
            lastIndex + 3,
            firstRow.length,
            table.shifts.length + 2,
            firstRow.length,
          );
        } catch (error: any) {
          console.log(error);
          if (error.message === 'Cannot merge already merged cells') {
          } else {
            throw error;
          }
        }
      }
      if (i > 0 && i === lastIndex) {
        try {
          ws.mergeCells(
            result + 3,
            firstRow.length,
            lastIndex + 2,
            firstRow.length,
          );
        } catch (error: any) {
          console.log(error);
          if (error.message === 'Cannot merge already merged cells') {
          } else {
            throw error;
          }
        }
      }
    }

    for (let i = 0; i < reversedDates.length + 2; i++) {
      ws.getColumn(i + 1).width = 16;
      for (let j = 1; j <= table.shifts.length + 2; j++) {
        ws.getCell(j, i + 1).alignment = {
          horizontal: 'center',
          vertical: 'middle',
          wrapText: true,
        };

        ws.getRow(j).height = 40;
      }
    }
    return ws;
  });

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = `${list[0].tableName}`;
  a.click();
  URL.revokeObjectURL(url);
};
const handleGenerateExcel = async (
  appState: any,
  tables: IInterTeamTablePopulate[],
  singleTable: boolean = false,
) => {
  let shifts: { shifts: tableS[]; tableName: string }[] = [];

  if (singleTable) {
    if (tables[0] && tables[0]?.teams) {
      const teamSlots = await Promise.all(
        tables[0]?.teams.map(async (teamId: string) => {
          return await getAllTeamSlots({
            teamIds: [teamId],
            startDate: appState?.dateRange[0],
            endDate: appState?.dateRange[appState?.dateRange.length - 1],
            includeShiftTypes: [],
            includeUsernames: [],
          });
        }),
      );
      const result: PopulatedSlot[] = teamSlots?.flat() as PopulatedSlot[];

      let objShifts: tableS[] = [];

      tables.forEach((group) => {
        if (group.groups) {
          group.groups.forEach((groupItem) => {
            if (groupItem.shifts) {
              groupItem.shifts.forEach((shift: any) => {
                const teamName =
                  appState?.myTeams?.find(
                    (t) => t._id?.toString() === shift?.team,
                  )?.name ?? 'No Data';

                objShifts.push({
                  shift: shift.title,
                  group: groupItem.name,
                  color: shift.color,
                  teamName: teamName,
                  _id: shift._id,
                });
              });
            }
          });
        }
      });

      shifts = [{ shifts: objShifts, tableName: tables[0]?.name ?? 'No Data' }];

      generateExcel(appState, shifts, result);
    }
  } else {
    const teamSlots = await Promise.all(
      tables &&
        tables[0]?.teams.map(async (teamId: string) => {
          return await getAllTeamSlots({
            teamIds: [teamId],
            startDate: appState?.dateRange[0],
            endDate: appState?.dateRange[appState?.dateRange.length - 1],
            includeShiftTypes: [],
            includeUsernames: [],
          });
        }),
    );
    const result: PopulatedSlot[] = teamSlots?.flat() as PopulatedSlot[];

    tables.forEach((item) => {
      let tableShifts: tableS[] = [];

      if (item.groups) {
        item.groups.forEach((group) => {
          if (group.shifts) {
            group.shifts.forEach((shift: any) => {
              const teamName =
                appState?.myTeams?.find(
                  (t) => t._id?.toString() === shift?.team,
                )?.name ?? 'No Data';

              tableShifts.push({
                shift: shift.title,
                group: group.name,
                color: shift.color,
                teamName: teamName,
                _id: shift._id,
              });
            });
          }
        });
      }

      shifts.push({ shifts: tableShifts, tableName: item.name });
    });

    generateExcel(appState, shifts, result);
  }
};
export default handleGenerateExcel;
