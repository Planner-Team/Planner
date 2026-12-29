import { Shift } from '../utils/types';

export const getAbsenceColor = (
  title: string, 
  activeTeamShiftsAllTypes: Shift[] | undefined
): string => {
  const shift = activeTeamShiftsAllTypes?.find(
    (s) => s.type === 'absence' && s.title === title
  );
  return shift?.color || '#26bfbf';
};

export const formatDate = (dateStr: string): string => {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  return date.toLocaleDateString('he-IL', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export const formatRequestDate = (dateStr: string): string => {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  return date.toLocaleDateString('he-IL', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};