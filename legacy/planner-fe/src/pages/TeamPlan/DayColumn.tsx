import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import CustomDateHeader from "../../components/HomePageComponents/CustomDateHeader/CustomDateHeader";
import { getTextColor } from "../../utils/getTextColor";
import {
    CalendarEvent,
    CalendarEventUser,
    DayColumnProps,
    EventLayout,
    OverlappingEventGroup,
    EventColumnMap,
} from "./types";
import { formatTime } from "../../utils/formatDate";
import { useAppState } from "../../state/appState";
import { observer } from "mobx-react";
import { calendarUIStore } from "../../state/CalendarUIStore";


const isFullDayEvent = (event: CalendarEvent): boolean => {
    const start = new Date(event.start);
    const end = new Date(event.end);
    const durationHours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
    return durationHours >= 14 || durationHours < 3;
};

const eventsOverlap = (e1: CalendarEvent, e2: CalendarEvent): boolean => {
    const e1Start = new Date(e1.start).getTime();
    const e1End = new Date(e1.end).getTime();
    const e2Start = new Date(e2.start).getTime();
    const e2End = new Date(e2.end).getTime();
    return e1Start < e2End && e1End > e2Start;
};

const getWidthClass = (width: number, weekView: boolean): string => {
    if (weekView && width < 30) return "is-narrow";
    return "";
};

const renderUserNames = (users: CalendarEventUser[]): string => {
    return users.map((user) => user.name).join(", ");
};



const DayColumn = ({ day, events, isToday, onSelectEvent }: DayColumnProps) => {
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const appState = useAppState();
  const tourHighlightSlotId = calendarUIStore.tourHighlightSlotId;

  // Find current/next shift workd on time
  const getCurrentOrNextShift = useCallback(() => {
    const now = new Date();
    const today = day.toDateString();
    
    // Filter events for today
    const todayEvents = events.filter((e) => {
      const eventDate = new Date(e.start).toDateString();
      return eventDate === today;
    });
    
    if (todayEvents.length === 0) return null;
    
    // Find current shift (includes current time)
    const currentShift = todayEvents.find((event) => {
      const start = new Date(event.start);
      const end = new Date(event.end);
      return now >= start && now <= end;
    });
    
    if (currentShift) return currentShift._id;
    
    // Find next shift (starts after current time)
    const nextShift = todayEvents
      .filter((event) => new Date(event.start) > now)
      .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime())[0];
    
    return nextShift?._id || todayEvents[0]?._id;
  }, [events, day]);

  // Auto-select on mount
  useEffect(() => {
    if (isToday && !selectedEventId) {
      const currentNextId = getCurrentOrNextShift();
      if (currentNextId) {
        setSelectedEventId(currentNextId);
      }
    }
  }, [isToday, getCurrentOrNextShift, selectedEventId]);
    const [hoveredEventId, setHoveredEventId] = useState<string | null>(null);
    const [tooltipPosition, setTooltipPosition] = useState<{ x: number; y: number } | null>(null);
    const [containerHeight, setContainerHeight] = useState<number>(0);
    const eventRefs = useRef<Record<string, HTMLDivElement | null>>({});
    const contentRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const updateHeight = () => {
            if (contentRef.current) {
                setContainerHeight(contentRef.current.clientHeight);
            }
        };
        updateHeight();
        window.addEventListener("resize", updateHeight);
        return () => window.removeEventListener("resize", updateHeight);
    }, []);


    const slotHeight = containerHeight > 0 ? containerHeight / 24 : 30;
    const timeSlots = useMemo<number[]>(() => Array.from({ length: 24 }, (_, i) => i), []);


    const eventLayouts = useMemo<EventLayout[]>(() => {
        if (events.length === 0 || slotHeight === 0) return [];

        const GAP = 0.5;

        // Step 1: Sort by start time ASCENDING
        const sorted: CalendarEvent[] = [...events].sort((a, b) => {
            const aStart = new Date(a.start).getTime();
            const bStart = new Date(b.start).getTime();
            return aStart - bStart;
        });

        // Step 2: Group overlapping events
        const groups: OverlappingEventGroup[] = [];
        let currentGroup: CalendarEvent[] = [];

        for (const event of sorted) {
            if (currentGroup.length === 0) {
                currentGroup.push(event);
            } else {
                const overlapsWithGroup = currentGroup.some((e) => eventsOverlap(e, event));

                if (overlapsWithGroup) {
                    currentGroup.push(event);
                } else {
                    groups.push([...currentGroup]);
                    currentGroup = [event];
                }
            }
        }

        if (currentGroup.length > 0) {
            groups.push(currentGroup);
        }

        // Step 3: Calculate layouts for each group
        const layouts: EventLayout[] = [];

        for (const groupEvents of groups) {
            // Sort group by duration DESCENDING, then start ASCENDING
            const sortedGroup: CalendarEvent[] = [...groupEvents].sort((a, b) => {
                const aStart = new Date(a.start).getTime();
                const bStart = new Date(b.start).getTime();
                const aEnd = new Date(a.end).getTime();
                const bEnd = new Date(b.end).getTime();
                const aDuration = aEnd - aStart;
                const bDuration = bEnd - bStart;

                if (bDuration !== aDuration) {
                    return bDuration - aDuration;
                }
                return aStart - bStart;
            });

            // Greedy column assignment for this group
            const columnEndTimes: number[] = [];
            const columnIndexMap: EventColumnMap = new Map();

            for (const event of sortedGroup) {
                const startTime = new Date(event.start).getTime();
                const endTime = new Date(event.end).getTime();
                const eventId = event.originalId ? event.originalId : event._id;

                let columnIndex = -1;

                for (let i = 0; i < columnEndTimes.length; i++) {
                    if (columnEndTimes[i] <= startTime) {
                        columnIndex = i;
                        columnEndTimes[i] = endTime;
                        break;
                    }
                }

                if (columnIndex === -1) {
                    columnIndex = columnEndTimes.length;
                    columnEndTimes.push(endTime);
                }

                columnIndexMap.set(eventId, columnIndex);
            }

            // Total columns for this group
            const totalColumns = columnEndTimes.length;

            // Convert minimum pixel height to percent
            const MIN_HEIGHT_PX = 30;
            const minHeightPercent = containerHeight > 0 ? (MIN_HEIGHT_PX / containerHeight) * 100 : 0;

            // Calculate layout for each event in the group
            for (const event of sortedGroup) {
                const eventId = event.originalId ? event.originalId : event._id;
                const startMs = new Date(event.start).getTime();
                const endMs = new Date(event.end).getTime();
                const durationMinutes = (endMs - startMs) / (1000 * 60);

                const columnIndex = columnIndexMap.get(eventId) || 0;

                const width = 92 / totalColumns;
                const left = columnIndex * (width + GAP);

                const startHour = new Date(event.start).getHours();
                const startMin = new Date(event.start).getMinutes();
                const top = startHour * slotHeight + (startMin * slotHeight) / 60;
                const height = Math.max((durationMinutes / 60) * slotHeight, MIN_HEIGHT_PX);

                // Convert to percent
                const topPercent = containerHeight > 0 ? (top / containerHeight) * 100 : 0;
                const heightPercent = containerHeight > 0 ? (height / containerHeight) * 100 : minHeightPercent;

                layouts.push({
                    event,
                    eventId,
                    top: topPercent,
                    height: heightPercent,
                    left,
                    width,
                    totalColumns,
                    columnIndex,
                    fullDay: isFullDayEvent(event),
                });
            }
        }

        return layouts;
    }, [events, slotHeight, containerHeight]);

    // Hover expand offsets in percent
    const EXPAND_TOP_OFFSET_PERCENT = 2 / Math.max(containerHeight, 1) * 100;
    const EXPAND_HEIGHT_OFFSET_PERCENT = 4 / Math.max(containerHeight, 1) * 100;

    //hover
    const handleMouseEnter = useCallback(
        (event: CalendarEvent, eventId: string, e: React.MouseEvent<HTMLDivElement>) => {
            setHoveredEventId(eventId);

            if (isFullDayEvent(event)) {
                const rect = e.currentTarget.getBoundingClientRect();
                setTooltipPosition({
                    x: rect.left + rect.width / 2,
                    y: rect.top + 45,
                });
            } else {
                document.querySelectorAll(`[data-original-id="${eventId}"]`).forEach((el) => {
                    el.classList.add("is-hovered-connected");
                });
            }
        },
        []
    );

    const handleMouseLeave = useCallback(() => {
        setHoveredEventId(null);
        setTooltipPosition(null);
        document.querySelectorAll(".is-hovered-connected").forEach((el) => {
            el.classList.remove("is-hovered-connected");
        });
    }, []);

    const hoveredLayout = eventLayouts.find(
        (layout) => layout.eventId === hoveredEventId
    );
    const hoveredEvent = hoveredLayout?.event ?? null;

    return (
        <div
            className={`separate-day-column day-column-wrapper ${isToday ? "rbc-today is-today" : ""
                }`}
        >
            <CustomDateHeader date={day} border/>
            <div ref={contentRef} className="day-column-content">
                {/* Background grid */}
                <div className="day-column-background">
                    {timeSlots.map((hour) => (
                        <div key={hour} className="time-slot-bg" style={{ height: slotHeight }} />
                    ))}
                </div>

                {/* Time labels - every 2 hours */}
                <div className="day-column-time-labels">
                    {timeSlots
                        .filter((hour) => hour % 2 === 0)
                        .map((hour) => (
                            <div
                                key={hour}
                                className="time-slot-label"
                                style={{ height: slotHeight * 2 }}
                            >
                                <span>{`${String(hour).padStart(2, "0")}:00`}</span>
                            </div>
                        ))}
                </div>

                {/* Events */}
                <div className="day-column-events">
                    {eventLayouts.map((layout) => {
                        const { event, eventId, top, height, left, width, totalColumns, fullDay } = layout;
                        const isHovered = hoveredEventId === eventId;
                        const isWideEnough = totalColumns <= 3 || width > 40;

                        const shouldExpand = !fullDay && isHovered;
                        const widthClass = getWidthClass(width, appState.displayType === 'week');

                        const computedTop = shouldExpand ? top - EXPAND_TOP_OFFSET_PERCENT : top;
                        const computedHeight = shouldExpand ? height + EXPAND_HEIGHT_OFFSET_PERCENT : height;
                        const computedLeft = shouldExpand ? 2 : left;
                        const computedWidth = appState.displayType === 'day' ? width : shouldExpand ? 90 : width;
                        
                        const showFullInfo = (isHovered && !fullDay) || isWideEnough;
                        const showTime = showFullInfo || height > 30 || appState.displayType === 'day';
                        const showUsers = showFullInfo || (event.users && event.users.length > 0 && (height > 50 || appState.displayType === 'day'));

                        return (
                            <div
                                key={eventId}
                                ref={(el) => {
                                    eventRefs.current[eventId] = el;
                                }}
                                data-original-id={eventId}
                                data-tour={tourHighlightSlotId === eventId ? "tour-shift-event" : undefined}
                                className={`rbc-event separate-event custom-event ${fullDay ? "is-full-day" : ""} ${widthClass}`}
                                onClick={() => onSelectEvent(event)}
                                onMouseEnter={(e) => {
                                    if (appState.displayType === 'week') { handleMouseEnter(event, eventId, e) }
                                }}
                                onMouseLeave={handleMouseLeave}
                                style={{
                                    top: `${computedTop}%`,
                                    left: `${computedLeft}%`,
                                    width: `${computedWidth}%`,
                                    height: `${computedHeight}%`,
                                    backgroundColor: event.color === "white" ? "#1a73e8" : event.color,
                                    color: getTextColor(event.color!),
                                    zIndex: isHovered ? 100 : 2,
                                }}
                            >
                                <div className="custom-event-title">{event.title}</div>
                                {showTime && (
                                    <div className="custom-event-body">
                                        <span className="custom-event-time-badge">
                                            {formatTime(event.start)} - {formatTime(event.end)}
                                        </span>
                                    </div>
                                )}
                                {showUsers && (
                                    <div className="custom-event-users">
                                        {renderUserNames(event.users!)}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Full Day Event Tooltip */}
            {hoveredEvent && tooltipPosition && (
                <div className="full-day-tooltip" style={{
                    left: tooltipPosition.x,
                    top: tooltipPosition.y,
                    backgroundColor: hoveredEvent.color,
                    color: getTextColor(hoveredEvent.color!),
                }}>
                    <div className="tooltip-title">{hoveredEvent.title}</div>
                    <div className="tooltip-time">
                        {formatTime(hoveredEvent.start)} - {formatTime(hoveredEvent.end)}
                    </div>
                    {hoveredEvent.users && hoveredEvent.users.length > 0 && (
                        <div className="tooltip-users">
                            {hoveredEvent.users.map((user) => user.name).join(', ')}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default observer(DayColumn);