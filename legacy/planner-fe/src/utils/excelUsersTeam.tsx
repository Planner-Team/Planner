import { Workbook } from 'exceljs';
import { getTextColor } from './getTextColor';

const DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];

const GRID_COLOR = 'FFD8DEE4';
const THIN_BORDER = {
  top: { style: 'thin' as const, color: { argb: GRID_COLOR } },
  bottom: { style: 'thin' as const, color: { argb: GRID_COLOR } },
  left: { style: 'thin' as const, color: { argb: GRID_COLOR } },
  right: { style: 'thin' as const, color: { argb: GRID_COLOR } },
};

const toArgb = (color?: string, fallback = 'FFFFFF') => {
  if (!color) return `FF${fallback}`;
  let hex = color.replace('#', '').trim();
  if (hex.length === 8) hex = hex.substring(0, 6);
  return /^[0-9A-Fa-f]{6}$/.test(hex)
    ? `FF${hex.toUpperCase()}`
    : `FF${fallback}`;
};

const isSameCalendarDay = (a: Date, b: Date) =>
  a.getDate() === b.getDate() &&
  a.getMonth() === b.getMonth() &&
  a.getFullYear() === b.getFullYear();

const formatColumnDate = (date: Date) =>
  `${date.getDate()}/${date.getMonth() + 1}/${String(date.getFullYear()).slice(-2)}`;

const generateExcel = async (
  usersList: any[],
  teamName: string,
  slots: any[],
  displayDates: Date[],
) => {
  try {
    const wb = new Workbook();
    const ws = wb.addWorksheet(teamName || 'איוש');
    const dates = displayDates ?? [];

    // Mirror the on-screen table: RTL sheet with the frozen name column on
    // the right and the frozen date header on top.
    ws.views = [
      { state: 'frozen', rightToLeft: true, xSplit: 1, ySplit: 1 },
    ];

    // Header row — corner cell "איוש צוות" + date columns.
    const cornerCell = ws.getCell(1, 1);
    cornerCell.value = `איוש צוות ${teamName ?? ''}`;
    cornerCell.style = {
      font: { bold: true, size: 12, color: { argb: 'FF334155' } },
      alignment: { horizontal: 'center', vertical: 'middle', wrapText: true },
      fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF7F9FB' } },
      border: THIN_BORDER,
    };
    ws.getColumn(1).width = 22;

    dates.forEach((date, index) => {
      const cell = ws.getCell(1, index + 2);
      cell.value = `${formatColumnDate(date)}\n${DAYS[date.getDay()]}`;
      cell.style = {
        font: { bold: true, size: 11, color: { argb: 'FF334155' } },
        alignment: { horizontal: 'center', vertical: 'middle', wrapText: true },
        fill: {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFF7F9FB' },
        },
        border: THIN_BORDER,
      };
      ws.getColumn(index + 2).width = 13;
    });
    ws.getRow(1).height = 36;

    // Index slots per user once, same as the table's slotsPerUser map.
    const slotsByUser = new Map<string, any[]>();
    (slots ?? []).forEach((slot) => {
      slot?.users?.forEach((userInSlot: any) => {
        const id = userInSlot?._id?.toString();
        if (!id) return;
        const list = slotsByUser.get(id) ?? [];
        list.push(slot);
        slotsByUser.set(id, list);
      });
    });

    const seenTeamLeads = new Set<string>();
    let rowIndex = 2;

    usersList.forEach((user) => {
      // Same thin separator the table draws above the first team lead of a
      // team.
      if (
        user.role === 'teamLead' &&
        !seenTeamLeads.has(user.teamViewPermissions?.[0]?.toString())
      ) {
        seenTeamLeads.add(user.teamViewPermissions?.[0]?.toString());
        const separatorRow = ws.getRow(rowIndex);
        separatorRow.height = 6;
        for (let col = 1; col <= dates.length + 1; col++) {
          ws.getCell(rowIndex, col).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFF6F8FA' },
          };
        }
        rowIndex++;
      }

      const userSlots = slotsByUser.get(user._id?.toString()) ?? [];
      const activeDates: string[] = user.activeDates?.[0]?.date ?? [];

      const nameCell = ws.getCell(rowIndex, 1);
      nameCell.value = user.name ?? '';
      nameCell.style = {
        font: {
          size: 12,
          bold: false,
          color: { argb: 'FF334155' },
        },
        alignment: { horizontal: 'center', vertical: 'middle', wrapText: true },
        fill: {
          type: 'pattern',
          pattern: 'solid',
          fgColor: {
            argb:
              user.role === 'teamLead'
                ? 'FFE6F7F2'
                : user.isonCall
                  ? 'FFE9ECEF'
                  : 'FFFFFFFF',
          },
        },
        border: THIN_BORDER,
      };

      let rowHeight = 26;

      dates.forEach((date, colIndex) => {
        const cell = ws.getCell(rowIndex, colIndex + 2);
        cell.style = {
          alignment: { horizontal: 'center', vertical: 'middle', wrapText: true },
          font: { size: 10, color: { argb: 'FF000000' } },
          border: THIN_BORDER,
        };

        // onCall workers only get cells on their active dates; the table
        // shows a hatched placeholder everywhere else.
        if (user.isonCall) {
          const active = activeDates.some((activeDate) =>
            isSameCalendarDay(new Date(activeDate), date),
          );
          if (!active) {
            cell.fill = {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: 'FFF3F4F6' },
            };
            return;
          }
        }

        let titles: string[] = [];
        let colorOfCell = 'white';
        let temporaryColor = 'white';

        userSlots.forEach((slot) => {
          if (!isSameCalendarDay(new Date(slot.date), date)) return;
          if (colorOfCell === 'white') {
            if (slot.shift?.type === 'shift') {
              colorOfCell = slot.shift?.color ?? 'white';
            } else {
              temporaryColor = slot.shift?.color ?? 'white';
            }
          }
          if (slot.shift?.title) titles.push(slot.shift.title);
        });
        if (colorOfCell === 'white') colorOfCell = temporaryColor;

        const isColored =
          colorOfCell && colorOfCell.toLowerCase() !== 'white';
        if (titles.length > 0) {
          cell.value = titles.join('+');
          rowHeight = Math.max(
            rowHeight,
            10 + Math.ceil(cell.value.length / 16) * 15,
          );
        }
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: {
            argb: isColored ? toArgb(colorOfCell) : 'FFFFFFFF',
          },
        };
        cell.font = {
          size: 10,
          color: {
            argb:
              isColored && getTextColor(colorOfCell) !== 'black'
                ? 'FFFFFFFF'
                : 'FF000000',
          },
        };
      });

      ws.getRow(rowIndex).height = rowHeight;
      rowIndex++;
    });

    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `איוש - ${teamName}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Error generating Excel file:', error);
  }
};

const handleGenerateExcelOfUsersTeam = async (
  appState: any,
  usersTeam: any,
  teamName: string,
  towWeekData: any,
  displayDates?: Date[],
) => {
  generateExcel(usersTeam, teamName, towWeekData, displayDates ?? []);
};

export default handleGenerateExcelOfUsersTeam;
