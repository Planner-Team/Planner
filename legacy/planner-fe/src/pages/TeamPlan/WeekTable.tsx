import { useMemo } from "react";
import DayColumn from "./DayColumn";
import { CalendarEvent } from "./types";

interface WeekTableInterface {
  events: CalendarEvent[];
  selectedDate: Date;
  onSelectEvent: (event: CalendarEvent) => void;
}

const getWeekDays = (date: Date): Date[] => {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - start.getDay());
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return d;
  });
};

const isOvernightEvent = (event: CalendarEvent): boolean => {
  const start = new Date(event.start);
  const end = new Date(event.end);
  return (
    end.getHours() < start.getHours() ||
    (end.getHours() === start.getHours() && end.getMinutes() < start.getMinutes())
  );
};

export const getEventsForDay = (
  day: Date,
  events: CalendarEvent[]
): CalendarEvent[] => {
  const dayStart = new Date(day);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(day);
  dayEnd.setHours(23, 59, 59, 999);

  const result: CalendarEvent[] = [];

  const yesterday = new Date(day);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toDateString();
  const dayStr = day.toDateString();

  events.forEach((event) => {
    const eventStart = new Date(event.start);
    const eventEnd = new Date(event.end);
    const eventStartStr = eventStart.toDateString();

    // Check if event starts today
    if (eventStartStr === dayStr) {
      const isOvernight = isOvernightEvent(event);

      if (isOvernight) {
        result.push({
          ...event,
          _id: `${event._id}-evening`,
          originalId: event._id,
          end: dayEnd,
          isOvernightEnd: true,
        });
      } else {
        result.push({
          ...event,
          originalId: event.originalId ?? event._id,
        });
      }
    }
    // Check if overnight event started yesterday and continues today
    else if (isOvernightEvent(event) && eventStartStr === yesterdayStr) {
      const newEnd = new Date(dayStart);
      newEnd.setHours(
        eventEnd.getHours(),
        eventEnd.getMinutes(),
        eventEnd.getSeconds(),
        eventEnd.getMilliseconds()
      );

      result.push({
        ...event,
        _id: `${event._id}-morning`,
        originalId: event._id,
        start: dayStart,
        end: newEnd,
        isOvernightContinuation: true,
        isOvernightEnd: true,
      });
    }
  });

  return result;
};

export const isToday = (day: Date) => day.toDateString() === new Date().toDateString();

const WeekTable = ({ events, selectedDate, onSelectEvent }: WeekTableInterface) => {
  const safeDate = useMemo(() => {
    if (!selectedDate) return new Date();
    const d = selectedDate instanceof Date ? selectedDate : new Date(selectedDate);
    return isNaN(d.getTime()) ? new Date() : d;
  }, [selectedDate]);

  const weekDays = getWeekDays(safeDate);

  const eventsByDay = useMemo(() => {
    return weekDays.map((day) => ({
      day,
      events: getEventsForDay(day, events),
    }));
  }, [events, weekDays]);

  return (
    <div
      className="rbc-time-view week-table-main"
      style={{ border: "none", boxShadow: "none", borderRadius: "none" }}
    >
      <div className="separate-day-columns">
        {eventsByDay.map(({ day, events: dayEvents }) => (
          <DayColumn
            key={day.toISOString()}
            day={day}
            events={dayEvents}
            isToday={isToday(day)}
            onSelectEvent={onSelectEvent}
          />
        ))}
      </div>
    </div>
  );
};

export default WeekTable;