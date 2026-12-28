import { SlotShift } from '../hooks/hotkeys/types';
import { PopulateShift, PopulateSlot, Shift, Team } from './types';

const WEEKDAYS = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
] as const;

export const canAssignShift = (
  shift: Shift | SlotShift,
  date: Date,
  teamId: string,
): boolean => {
  if (shift.type !== 'shift') return true;
  const onThisDay =
    shift.daysOfWeek.includes(WEEKDAYS[date.getDay()]) || shift.nonRecurring;
  const inTeamBank =
    shift.team?.some(
      (team) =>
        (typeof team === 'string' ? team : team._id?.toString()) === teamId,
    ) ?? false;
  return onThisDay && inTeamBank;
};

export const toDateKey = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export const isSameCalendarDay = (
  slotDate: Date | string,
  date: Date,
): boolean => {
  const d = new Date(slotDate);
  return (
    d.getFullYear() === date.getFullYear() &&
    d.getMonth() === date.getMonth() &&
    d.getDate() === date.getDate()
  );
};

export const getAvailableShifts = (
  arrayOfShifts: Shift[][] | undefined,
  teamId: string,
  date: Date,
): Shift[] =>
  arrayOfShifts
    ?.find((shifts) =>
      shifts[0]?.team?.some((team: any) => team._id === teamId),
    )
    ?.filter(
      (shift) =>
        shift.daysOfWeek.includes(WEEKDAYS[date.getDay()]) ||
        shift.nonRecurring,
    ) ?? [];
