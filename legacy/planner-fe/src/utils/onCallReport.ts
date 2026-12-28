import ExcelJS from 'exceljs';
import dayjs from 'dayjs';
import isSameOrBefore from 'dayjs/plugin/isSameOrBefore';
dayjs.extend(isSameOrBefore);
import { PopulateUser } from './types';

function generateDateRange(start: string, end: string): string[] {
  const startDate = dayjs(start);
  const endDate = dayjs(end);
  const dates: string[] = [];
  let current = startDate;
  while (current.isSameOrBefore(endDate, 'day')) {
    dates.push(current.format('YYYY-MM-DD'));
    current = current.add(1, 'day');
  }
  return dates;
}

function generateLast12Months(): string[] {
  const months: string[] = [];
  const currentDate = dayjs();
  
  months.push(currentDate.format('YYYY-MM'));
  
  for (let i = 1; i <= 11; i++) {
    const month = currentDate.subtract(i, 'month');
    months.push(month.format('YYYY-MM'));
  }
  
  return months.sort((a, b) => dayjs(b).unix() - dayjs(a).unix());
}

function generateDatesForMonth(month: string): string[] {
  const startDate = dayjs(month).startOf('month');
  const endDate = dayjs(month).endOf('month');
  
  const dates: string[] = [];
  let current = startDate;
  
  while (current.isSameOrBefore(endDate, 'day')) {
    dates.push(current.format('YYYY-MM-DD'));
    current = current.add(1, 'day');
  }
  
  return dates;
}

const generateOnCallReport = async (
  teamData: { teamName: string; name: string; users: PopulateUser[] }[],
  filePath: string = 'onCall_report.xlsx',
) => {
  const workbook = new ExcelJS.Workbook();
  
  const last12Months = generateLast12Months();
  
  for (const monthKey of last12Months) {
    
    const dateRange = generateDatesForMonth(monthKey);
    
    const worksheet = workbook.addWorksheet(`${monthKey}`);
    worksheet.views = [{ rightToLeft: true }];
    
    const headers = ['שם', ...dateRange, 'סכום'];
    const headerRow = worksheet.addRow(headers);
    headerRow.font = { bold: true };
    headerRow.eachCell((cell) => {
      cell.alignment = { horizontal: 'center' };
    });
    
    worksheet.columns = headers.map((header) => ({
      header,
      key: header,
      width: 15,
    }));
    
    const totalByDay = new Array(dateRange.length).fill(0);
    let totalTotal = 0;
    
    for (const teamBlock of teamData) {
      const { teamName, name, users } = teamBlock;
      const teamRow = worksheet.addRow([teamName]);
      teamRow.font = { bold: true };
      teamRow.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'BDD7EE' },
      };
      worksheet.mergeCells(`A${teamRow.number}:Z${teamRow.number}`);
      
      let teamTotalByDay = new Array(dateRange.length).fill(0);
      let teamTotal = 0;
      
      for (const user of users) {
        const activeDates = user.activeDates
          .filter((d) => d.team === name)
          .flatMap((d) => d.date)
          .map((d) => {
            if (d === null) {
              console.log(user);
            }
            return d?.toString().split('T')[0] ?? '';
          });
        
        const row: (string | number)[] = [user.name];
        let userTotal = 0;
        
        dateRange.forEach((date, idx) => {
          const isActive = activeDates.includes(date);
          if (isActive) {
            row.push(1);
            userTotal++;
            teamTotalByDay[idx]++;
            totalByDay[idx]++;
            totalTotal++;
            teamTotal++;
          } else {
            row.push('');
          }
        });
        
        row.push(userTotal);
        const insertedRow = worksheet.addRow(row);
        
        insertedRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
          cell.alignment = { horizontal: 'center' };
          if (
            colNumber > 1 &&
            colNumber <= dateRange.length + 2 &&
            cell.value === 1
          ) {
            cell.fill = {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: 'C6EFCE' },
            };
          }
          if (colNumber >= dateRange.length + 2) {
            cell.fill = {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: 'b3b2b2' },
            };
          }
        });
      }
      
      const teamTotalRow = ['סכום', ...teamTotalByDay, teamTotal];
      const insertedTotalRow = worksheet.addRow(teamTotalRow);
      insertedTotalRow.eachCell((cell) => {
        cell.font = { bold: true };
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'D9D9D9' },
        };
        cell.alignment = { horizontal: 'center' };
      });
    }
    
    const finalRow = worksheet.addRow(['סכום כללי', ...totalByDay, totalTotal]);
    finalRow.eachCell((cell, col) => {
      cell.font = { bold: true };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'b3b2b2' },
      };
      cell.alignment = { horizontal: 'center' };
    });
  }
  
  const buf = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buf], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filePath;
  a.click();
  URL.revokeObjectURL(url);
  console.log(`✅ Report generated: ${filePath}`);
};

export default generateOnCallReport;