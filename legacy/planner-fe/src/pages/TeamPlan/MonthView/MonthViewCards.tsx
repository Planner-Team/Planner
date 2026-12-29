import { useMemo, useState } from 'react';
import { observer } from 'mobx-react';
import {
    startOfMonth,
    endOfMonth,
    startOfWeek,
    endOfWeek,
    eachDayOfInterval,
    isSameMonth,
    isSameDay,
    format,
} from 'date-fns';
import { he } from 'date-fns/locale';
import { Modal } from 'antd';
import './MonthViewCards.scss';
import { getTextColor } from '../../../utils/getTextColor';
import { useAppState } from '../../../state/appState';
import TaskModal from '../TaskModal/TaskModal';
import ChatBadge from '../../../components/HomePageComponents/ChatBadge/ChatBadge';
import { TaskModalTrigger } from '../TaskModal/TaskModalTrigger/TaskModalTrigger';
import { CalendarEvent } from '../types';
import { PopulateUser } from '../../../utils/types';

interface TeamSlot {
    date: string | Date;
    shift?: {
        _id?: string;
        isActive?: boolean;
        startTime?: string;
        endTime?: string;
        type?: string;
        color?: string;
        title?: string;
        notes?: string;
    };
    users?: PopulateUser[];
    teamLeadNote?: string;
}

interface MonthViewCardsProps {
    currentDate: Date;
    events: CalendarEvent[];
}

const MonthViewCards = observer(
    ({ currentDate, events }: MonthViewCardsProps) => {
        const appState = useAppState();
        const [openTasks, setOpenTasks] = useState<boolean>(false);
        const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
        const [selectedSlotTask, setSelectedSlotTask] = useState<any>(null);


        // Memoize week calculations
        const weeks = useMemo(() => {
            const monthStart = startOfMonth(currentDate);
            const monthEnd = endOfMonth(currentDate);
            const calStart = startOfWeek(monthStart, { locale: he });
            const calEnd = endOfWeek(monthEnd, { locale: he });
            const days = eachDayOfInterval({ start: calStart, end: calEnd });
            return Array.from({ length: Math.ceil(days.length / 7) }, (_, i) =>
                days.slice(i * 7, (i + 1) * 7),
            );
        }, [currentDate]);

        const dayNames = [
            'יום ראשון',
            'יום שני',
            'יום שלישי',
            'יום רביעי',
            'יום חמישי',
            'יום שישי',
            'יום שבת',
        ];
        // Memoize events lookup map
        const eventsByDay = useMemo(() => {
            const map = new Map<string, CalendarEvent[]>();
            events.forEach((event) => {
                if (!event.start) return;
                const dayKey = new Date(event.start).toDateString();
                const existing = map.get(dayKey) || [];
                map.set(dayKey, [...existing, event]);
            });
            return map;
        }, [events]);

        // Memoize slots lookup map
        const slotsByDay = useMemo(() => {
            const map = new Map<string, TeamSlot[]>();
            (appState.teamSlots ?? []).forEach((slot) => {
                const slotDate = new Date(slot.date);
                if (!slot.shift?.isActive) return;
                if (
                    slot.shift?.nonRecurring &&
                    (slot.users?.length ?? 0) === 0
                )
                    return;
                const dayKey = slotDate.toDateString();
                const existing = map.get(dayKey) || [];
                map.set(dayKey, [...existing, slot as TeamSlot]);
            });
            return map;
        }, [appState.teamSlots]);

        // UseMemo for filtered events
        const getEventsForDay = useMemo(() => {
            return (day: Date): CalendarEvent[] => {
                const dayKey = day.toDateString();
                return eventsByDay.get(dayKey) || [];
            };
        }, [eventsByDay]);

        // UseMemo for filtered slots
        const getSlotsForDay = useMemo(() => {
            return (day: Date): TeamSlot[] => {
                const dayKey = day.toDateString();
                return slotsByDay.get(dayKey) || [];
            };
        }, [slotsByDay]);

        const hasTasks = useMemo(() => {
            return (day: Date): boolean => getSlotsForDay(day).length > 0;
        }, [getSlotsForDay]);

        const handleClick = async (event: CalendarEvent, e: React.MouseEvent) => {
  e.stopPropagation();
  const eventId = event.originalId || event._id;
  setSelectedEvent({ ...event, _id: eventId } as CalendarEvent);
  setOpenTasks(true);

    if (eventId) setSelectedSlotTask(appState.slotTaskCache[eventId] ?? null);

};

        return (
            <>
                <div className="month-view-cards" data-tour="month-view">
                    <div className="month-view-header">
                        {dayNames.map((d) => (
                            <div key={d} className="day-header">
                                <span>{d}</span>
                            </div>
                        ))}
                    </div>

                    <div className="month-view-grid">
                        {weeks.map((week) =>
                            week.map((day) => {
                                const isCurrentMonth = isSameMonth(day, currentDate);
                                const dayEvents = getEventsForDay(day);
                                const isToday = isSameDay(day, new Date());
                                const hasTasksForDay = hasTasks(day);

                                return (
                                    <div
                                        key={day.toISOString()}
                                        className={`day-card ${!isCurrentMonth ? 'other-month' : ''
                                            } ${isToday ? 'today' : ''} ${hasTasksForDay ? 'has-slots' : ''
                                            }`}
                                    >
                                        <div className="day-card-header">
                                            <ChatBadge date={day} />
                                            <span className="day-number">
                                                {format(day, 'd')}
                                            </span>
                                            <TaskModalTrigger date={day} />
                                        </div>
                                        <div className="day-card-events">
                                            {dayEvents.map((event) => (
                                                <div
                                                    className="event-popover-wrapper"
                                                    key={event._id}
                                                >
                                                    <div
                                                        className="day-card-event"
                                                        style={{
                                                            backgroundColor:
                                                                event.color,
                                                            color: getTextColor(
                                                                event.color ??
                                                                '#888888',
                                                            ),
                                                        }}
                                                        onClick={(e) =>
                                                            handleClick(event, e)
                                                        }
                                                    >
                                                        <span className="event-title">
                                                            {event.title}
                                                        </span>
                                                        <span className="event-time">
                                                            {
                                                                event.shift
                                                                    ?.startTime
                                                            }
                                                        </span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                );
                            }),
                        )}
                    </div>
                </div>

                {openTasks && selectedEvent && (
                    <Modal
                        width="25%"
                        open={openTasks}
                        footer={null}
                        onCancel={() => {
                            setOpenTasks(false);
                            setSelectedEvent(null);
                        }}
                        closable={false}
                    >
                        <TaskModal
                            slotTask={selectedSlotTask}
                            slot={selectedEvent}
                            userInfo={appState.userInfo}
                            typeOfShift={selectedEvent.shift?.type || 'shift'}
                        />
                    </Modal>
                )}
            </>
        );
    }
);

export default MonthViewCards;