export interface CalendarEventUser {
  _id: string;
  name: string;
  email?: string;
  avatar?: string;
  [key: string]: unknown;
}

export interface CalendarEvent {
  _id: string;
  originalId?: string;
  title: string;
  start: Date | string | number;
  end: Date | string | number;
  color?: string;
  users?: CalendarEventUser[];
  allDay?: boolean;
  description?: string;
  location?: string;
  shift?: {
    startTime?: string;
    type?: string;
  };
  slotTask?: unknown;
  [key: string]: unknown;
}

export interface EventLayout {
  event: CalendarEvent;
  eventId: string;
  top: number;
  height: number;
  left: number;
  width: number;
  totalColumns: number;
  columnIndex: number;
  fullDay: boolean;
  isOvernightContinuation?: boolean;
}

export interface DayColumnProps {
  day: Date;
  events: CalendarEvent[];
  previousDayEvents?: CalendarEvent[];
  isToday: boolean;
  onSelectEvent: (event: CalendarEvent) => void;
}

export type EventUpdate = Partial<Omit<CalendarEvent, '_id'>>;

export type OverlappingEventGroup = CalendarEvent[];

/** Result of the greedy column assignment algorithm */
export interface ColumnAssignment {
  columnIndex: number;
  columnEndTimes: number[];
}

/** Map of event ID to its assigned column index */
export type EventColumnMap = Map<string, number>;