const formatDate = (date: Date) => {
  const dayOfWeek = date.toLocaleString('he-IL', { weekday: 'long' });
  const dayOfMonth = date.toLocaleString('he-IL', { day: 'numeric' });
  const month = date.toLocaleString('he-IL', { month: 'long' });

  const formattedDate = `${dayOfWeek}, ${dayOfMonth} ${month}`;
  return formattedDate;
};
export default formatDate;

export const formatTime = (
  date: Date | string | number | null | undefined,
): string => {
  if (!date) return '--:--';
  const dateObj = date instanceof Date ? date : new Date(date);
  if (isNaN(dateObj.getTime())) return '--:--';
  return `${String(dateObj.getHours()).padStart(2, '0')}:${String(dateObj.getMinutes()).padStart(2, '0')}`;
};

export const formatTwoDigitDate = (date: Date = new Date()): string => {
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
  });
};
