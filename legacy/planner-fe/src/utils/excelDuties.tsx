import { Workbook } from 'exceljs';
import { endOfWeek, startOfWeek } from 'date-fns';
import { getTextColor } from './getTextColor';

const DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];

// Same palette the on-screen table uses
const TYPE_COLORS: Record<string, string> = {
  'web': '#ffe699',
  'סוג 1': '#bfbfbf',
  'סוג 2': '#ccccff',
  'סוג 3': '#99ccff',
  'סוג 4': '#ccff99',
  'סוג 5': '#ff9999',
  'תרגול': '#f8cbad',
  'סוג 6': '#f8cbad',
  'סוג 7': '#ddebf7',
};

export interface DutyPlanningRow {
  _id: { department: string; team: string; type: string };
  dates: { date: string | Date; users?: { name: string; phone?: string }[] }[];
}

const nameAtDate = (
  date: Date,
  dates: DutyPlanningRow['dates'],
): string => {
  const found = dates.find(
    (d) => new Date(d.date).getTime() === date.getTime(),
  );
  if (!found || !found.users?.length) return '';
  return found.users.map((u) => u.name).join(', ');
};

const border = {
  top: { style: 'thin' as const, color: { argb: '000000' } },
  bottom: { style: 'thin' as const, color: { argb: '000000' } },
  left: { style: 'thin' as const, color: { argb: '000000' } },
  right: { style: 'thin' as const, color: { argb: '000000' } },
};

/**
 * Exports טבלת תורנים (on-call table) for the currently displayed week:
 * one section of section shifts + one section of department on-call teams,
 * identical in structure to the on-screen table.
 */
const handleGenerateDutiesExcel = async (
  appState: any,
  sectionShifts: any[],
  sectionSlots: any[],
  dutySlots: DutyPlanningRow[],
) => {
  const wb = new Workbook();
  const ws = wb.addWorksheet('טבלת תורנים');

  const dateOptions: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  };
  const formatter = new Intl.DateTimeFormat('en-GB', dateOptions);

  const dateRange: Date[] = (appState.dateRange as (Date | string)[]).map(
    (d) => new Date(d),
  );
  const labels = dateRange.map(
    (date) =>
      `${formatter.format(date)} \n ${DAYS[(date.getDay() as number) % 7]}`,
  );

  const labelCols = ['משמרת', 'מחלקה', 'צוות', 'סוג'];
  const totalCols = labels.length + labelCols.length;

  // Title row
  const start = startOfWeek(appState.selectedDate);
  const end = endOfWeek(appState.selectedDate);
  ws.mergeCells(1, 1, 1, totalCols);
  ws.getCell(1, 1).value = `טבלת תורנים - ${formatter.format(
    new Date(start),
  )} - ${formatter.format(new Date(end))}`;
  ws.getCell(1, 1).font = { bold: true, size: 14 };

  // Date header row
  ws.addRow(['', ...labels, ...labelCols]);
  for (let i = 1; i <= totalCols; i++) {
    ws.getCell(2, i).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'dbdbdb' },
    };
  }

  let rowIndex = 3;

  // section shifts section
  sectionShifts.forEach((shift) => {
    const row: string[] = dateRange.map((date) => {
      const slot = sectionSlots.find(
        (s: any) =>
          s &&
          new Date(s.date).getTime() ===
            new Date(date).getTime() &&
          s.shift?._id === shift._id,
      );
      if (!slot) return '';
      return slot.users?.length
        ? slot.users.map((u: any) => u.name).join(', ')
        : slot.departmentResponsible?.name ?? '';
    });

    // First column is the empty label column under the title cell
    ws.addRow(['', ...row, shift.title, '', '', '']);
    ws.getCell(rowIndex, labels.length + 2).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: shift.color.replace(/^#/, '') },
    };
    ws.getCell(rowIndex, labels.length + 2).font = {
      color: {
        argb: getTextColor(shift.color) === 'white' ? 'FFFFFFFF' : 'FF000000',
      },
    };
    rowIndex++;
  });

  // Department on-call section, grouped by department like on screen
  const grouped = (dutySlots ?? []).reduce<Record<string, DutyPlanningRow[]>>(
    (acc, r) => {
      const key = r._id?.department ?? 'ללא';
      if (!acc[key]) acc[key] = [];
      acc[key].push(r);
      return acc;
    },
    {},
  );

  Object.keys(grouped).forEach((department) => {
    // Department divider row
    ws.addRow(['', ...Array(labels.length).fill('')]);
    ws.mergeCells(rowIndex, labels.length + 3, rowIndex, totalCols);
    ws.getCell(rowIndex, labels.length + 3).value = department;
    ws.getCell(rowIndex, labels.length + 3).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'd9d9d9' },
    };
    ws.getCell(rowIndex, labels.length + 3).font = { bold: true };
    rowIndex++;

    grouped[department]
      .sort((a, b) => a._id.type?.localeCompare(b._id.type))
      .forEach((duty) => {
        const row: string[] = dateRange.map((date) =>
          nameAtDate(date, duty.dates ?? []),
        );
        ws.addRow(['', ...row, '', department, duty._id.team, duty._id.type]);

        const typeColor = TYPE_COLORS[duty._id.type];
        if (typeColor) {
          ws.getCell(rowIndex, totalCols).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: typeColor.replace(/^#/, '') },
          };
        }
        rowIndex++;
      });
  });

  // Column widths + centered wrapped cells
  for (let c = 1; c <= totalCols; c++) {
    ws.getColumn(c).width = c > labels.length ? 14 : 18;
    for (let r = 1; r <= rowIndex; r++) {
      ws.getCell(r, c).alignment = {
        horizontal: 'center',
        vertical: 'middle',
        wrapText: true,
      };
      if (r > 1 && r < rowIndex) {
        ws.getCell(r, c).border = border;
      }
    }
  }

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = `תורנים ${formatter.format(new Date(start))} - ${formatter.format(
    new Date(end),
  )}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
};

export default handleGenerateDutiesExcel;
