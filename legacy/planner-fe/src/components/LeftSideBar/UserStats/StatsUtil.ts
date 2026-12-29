import { PopulateSlot, SlotTask } from '../../../utils/types';

export interface NextShiftDisplay {
  main: string;
  sub: string;
}

export interface NextShiftResult {
  date: Date;
  startTime: string;
  endTime: string;
  title: string;
  type: string;
  slotId?: string;
}

export interface TaskCount {
  total: number;
  incomplete: number;
  completed: number;
}

export type AbsenceResult = NextShiftResult;

// A physical worker exists in the DB as one User record per role (persona),
// all sharing the same username. Slots/tasks may be assigned to any of them,
// so match on _id OR username — else the stats run for the wrong persona.
export const userMatches = (
  user: { _id?: unknown; username?: unknown } | undefined,
  userId: string,
  username?: string,
): boolean =>
  Boolean(user) &&
  ((user as any)._id === userId ||
    (Boolean(username) && (user as any).username === username));

export const getFullTaskCount = (
  userId: string,
  tasks: SlotTask[],
  username?: string,
): TaskCount => {
  let total = 0;
  let incomplete = 0;
  let completed = 0;


  tasks.forEach(task => {
    (task.taskByUser || []).forEach(userTask => {
      (userTask.tasks || []).forEach(t => {
        if (userMatches(userTask.user, userId, username)) {
          total++;
          if (t.completed) completed++;
          else incomplete++;
        }
      });
    });
  });

  return { total, incomplete, completed };
};

export interface OpenTaskDetail {
  task: string;
  date: Date;
  slotTaskId?: string;
  slotTask: SlotTask;
}

export const getOpenTasks = (
  userId: string,
  tasks: SlotTask[],
  username?: string,
): OpenTaskDetail[] => {
  const openTasks: OpenTaskDetail[] = [];

  tasks.forEach(slotTask => {
    (slotTask.taskByUser || []).forEach(userTask => {
      if (!userMatches(userTask.user, userId, username)) return;
      (userTask.tasks || []).forEach(t => {
        if (!t.completed) {
          openTasks.push({
            task: t.task,
            date: new Date(slotTask.date),
            slotTaskId: slotTask._id?.toString(),
            slotTask,
          });
        }
      });
    });
  });

  return openTasks.sort((a, b) => a.date.getTime() - b.date.getTime());
};

const toDate = (date: Date, hhmm?: string): Date => {
  if (!hhmm) return new Date(NaN);
  const [h, m] = hhmm.split(':').map(Number);
  date.setHours(h, m, 0, 0);
  return date;
};

const getNextEvent = (
  teamSlots: PopulateSlot[],
  userId: string,
  eventTypes: string[],
  daysAhead: number = 30,
  username?: string
): NextShiftResult | null => {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endDate = new Date(today);
  endDate.setDate(today.getDate() + daysAhead);

  const sorted = [...teamSlots].sort((a, b) =>
    new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  for (const slot of sorted) {
    if (!slot.users?.some(u => userMatches(u, userId, username))) continue;
    if (!eventTypes.includes(slot.shift?.type ?? '')) continue;

    const slotDate = new Date(slot.date);
    slotDate.setHours(0, 0, 0, 0);
    if (slotDate < today || slotDate > endDate) continue;

    if (slotDate.getTime() === today.getTime()) {
      const start = toDate(slotDate, slot.shift.startTime)
      if (start <= now) continue;

    }

    return {
      date: new Date(slot.date),
      startTime: slot.shift?.startTime ?? '',
      endTime: slot.shift?.endTime ?? '',
      title: slot.shift?.title ?? '',
      type: slot.shift?.type ?? eventTypes[0],
      slotId: slot._id?.toString(),
    };
  }



  return null;
};

export const getNextShift = (teamSlots: PopulateSlot[], userId: string, daysAhead = 14, username?: string) =>
  getNextEvent(teamSlots, userId, ['shift'], daysAhead, username);

// החופשה הבאה counts both absence slots and a (future-facing) 'vacation'
// shift type — production may use a dedicated vacation type.
export const VACATION_EVENT_TYPES = ['absence', 'vacation'];

export const getNextAbsence = (teamSlots: PopulateSlot[], userId: string, daysAhead = 30, username?: string) =>
  getNextEvent(teamSlots, userId, VACATION_EVENT_TYPES, daysAhead, username);

const getEventDisplay = (
  event: NextShiftResult | null,
  showTimeToday: boolean,
  includeYear: boolean
): NextShiftDisplay => {
  if (!event) return { main: '—', sub: '' };

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const eventDate = new Date(event.date);
  eventDate.setHours(0, 0, 0, 0);
  const diffDays = Math.floor((eventDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return { main: showTimeToday ? event.startTime : 'היום', sub: '' };
  }
  if (diffDays === 1) {
    return { main: 'מחר', sub: `${event.startTime}` };
  }
  const formatted = new Intl.DateTimeFormat('he-IL', {
    day: 'numeric',
    month: 'numeric',
    ...(includeYear && { year: 'numeric' }),
  }).format(eventDate);

  return {
    main: formatted,
    sub: showTimeToday ? event.startTime : '',
  };
};

export const getEventCountdown = (
  event: NextShiftResult | null,
  useTime: boolean
): string => {
  if (!event) return '';

  const now = new Date();
  const target = new Date(event.date);

  if (useTime) {
    // ensure startTime exists and has expected format
    const parts = (event.startTime ?? '').match(/^(\d{1,2}):(\d{2})$/);
    if (parts) {
      target.setHours(Number(parts[1]), Number(parts[2]), 0, 0);
    } else {
      // If no valid startTime, fall back to midnight of that day
      target.setHours(0, 0, 0, 0);
    }
  }

  const diff = target.getTime() - now.getTime();
  if (diff <= 0) return 'עכשיו!';

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((diff % (1000 * 60)) / 1000);

  const timeStr = [hours, minutes, seconds]
    .map(n => n.toString().padStart(2, '0'))
    .join(':');

  return days > 0 ? `${days} ימים, ${timeStr}` : timeStr;
};

export const getNextShiftDisplay = (nextShift: NextShiftResult | null) => getEventDisplay(nextShift, true, false);
export const getNextAbsenceDisplay = (nextAbsence: AbsenceResult | null) => getEventDisplay(nextAbsence, false, true);