import { da } from 'date-fns/locale';
import { toDateKey } from './timelineTable.utils';

export type KeyFn<T> = (item: T) => string | readonly string[] | null;

const keysOf = <T>(item: T, keyFn: KeyFn<T>): readonly string[] => {
  const k = keyFn(item);
  return k === null ? [] : typeof k === 'string' ? [k] : k;
};

export function groupBy<T>(
  items: readonly T[] | null | undefined,
  keyFn: KeyFn<T>,
): Map<string, T[]> {
  const map = new Map<string, T[]>();
  if (!items) return map;
  for (const item of items) {
    for (const key of keysOf(item, keyFn)) {
      const list = map.get(key);
      if (!list) map.set(key, [item]);
      else if (list[list.length - 1] !== item) list.push(item);
    }
  }
  return map;
}
export function indexFirst<T>(
  items: readonly T[] | null | undefined,
  keyFn: KeyFn<T>,
): Map<string, T> {
  const map = new Map<string, T>();
  if (!items) return map;
  for (const item of items) {
    for (const key of keysOf(item, keyFn)) {
      if (!map.has(key)) map.set(key, item);
    }
  }
  return map;
}

export const userDayKey = (userId: string | undefined, date: Date | string) =>
  `${userId}|${toDateKey(new Date(date))}`;

/** Identifies a board slot by shift + calendar day (works for virtual slots too). */
export const slotKey = (slot: {
  shift?: { _id?: unknown } | string | null;
  date: Date | string;
}) => {
  const rawShift = slot.shift;
  const shiftId =
    typeof rawShift === 'string'
      ? rawShift
      : rawShift?._id != null
        ? String(rawShift._id)
        : '';
  return `${shiftId}|${toDateKey(new Date(slot.date))}`;
};

export const userDayOfMonthKey = (
  userId: string | undefined,
  date: Date | string,
) => {
  `${userId}|${new Date(date).getDate()}`;
};
