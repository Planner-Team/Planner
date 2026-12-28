import { SlotTask, PopulateSlot } from '../../utils/types';
import { isSameDay, isToday } from 'date-fns';
import './TeamPlan.scss';
import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { ConfigProvider, Modal } from 'antd';
import TaskModal from './TaskModal/TaskModal';
import NotificationModal from '../../components/NotificationModal/NotificationModal';
import { observer } from 'mobx-react';
import { useAppState } from '../../state/appState';
import { calendarUIStore } from '../../state/CalendarUIStore';
import NewDisplayUsers from '../../components/NewDisplayUsers/NewDisplayUsers';
import AlignedDirectionShiftBoard from '../AlignedDirectionShiftBoard/AlignedDirectionShiftBoard';
import WeekTable, { getEventsForDay } from './WeekTable';
import { CalendarEvent, CalendarEventUser } from './types';
import { HomePageHeader } from '../../components/HomePageComponents/HomePageHeader';
import DayColumn from './DayColumn';
import MonthViewCards from './MonthView/MonthViewCards';
import { isVisibleOnHomepage } from '../../utils/homepageSlotVisibility';

interface SlotWithTasks {
  slot: PopulateSlot;
  slotTask?: SlotTask | null;
}

// ---------- helper logic (outside the component) ----------

type BuildCalendarEventsOptions = {
  selectedShiftTypes: string[];
  filteredUsers: any[];
  displayPermission?: any;
  userInfo?: any;
};

function buildCalendarEvents(
  teamSlots: PopulateSlot[] | undefined,
  {
    selectedShiftTypes,
    filteredUsers,
    displayPermission,
    userInfo,
  }: BuildCalendarEventsOptions,
): CalendarEvent[] {
  if (!teamSlots) return [];

  const events: CalendarEvent[] = [];

  for (const event of teamSlots) {
    if (
      !selectedShiftTypes.includes('absence') &&
      filteredUsers.length !== 1
    ) {
      if (event.shift?.type === 'absence') continue;
    }

    const date = new Date(event.date);

    if (
      displayPermission?.active &&
      date >= new Date(displayPermission.date)
    ) {
      if (userInfo?.role === 'readonly') continue;
    }

    const startTimeStr = event.shift?.startTime;
    const endTimeStr = event.shift?.endTime;
    const startHour = parseInt(startTimeStr?.split(':')[0] || '0');
    const startMin = parseInt(startTimeStr?.split(':')[1] || '0');
    const endHour = parseInt(endTimeStr?.split(':')[0] || '0');
    const endMin = parseInt(endTimeStr?.split(':')[1] || '0');

    if (
      isNaN(startHour) ||
      isNaN(startMin) ||
      isNaN(endHour) ||
      isNaN(endMin)
    )
      continue;

    const start = new Date(date);
    start.setHours(startHour, startMin, 0, 0);

    const end = new Date(date);
    if (endHour === 0 && endMin === 0) {
      end.setHours(23, 59, 59, 999);
    } else {
      end.setHours(endHour, endMin, 0, 0);
    }

    if (isNaN(start.getTime()) || isNaN(end.getTime())) continue;

    events.push({
      _id: event._id ?? `temp-${Math.random()}`,
      originalId: event._id ?? undefined,
      start,
      end,
      title: event.shift?.title ?? '',
      color: event.shift?.color,
      ...event,
      users: (event.users ?? []) as unknown as CalendarEventUser[],
      shift: event.shift,
    });
  }

  return events;
}

function findDayEventToOpen(
  combinedEvents: CalendarEvent[],
  selectedDate: Date,
  now: Date = new Date(),
): CalendarEvent | null {
  const dayEvents = combinedEvents.filter((event) =>
    isSameDay(event.start, selectedDate),
  );

  if (dayEvents.length === 0) return null;

  const currentEvent = dayEvents.find(
    (event) => event.start <= now && now <= event.end,
  );

  if (currentEvent) return currentEvent;

  return dayEvents.reduce((closest, event) => {
    const distance = Math.abs(new Date(event.start).getTime() - now.getTime());
    const closestDistance = Math.abs(new Date(closest.start).getTime() - now.getTime());
    return distance < closestDistance ? event : closest;
  }, dayEvents[0]);
}

function isSlotVisibleOnSelectedDay(
  selectedDate: Date,
  slot: PopulateSlot,
): boolean {
  if (!slot?.date || !slot.shift) return false;

  const selectedDay = new Date(selectedDate);
  selectedDay.setHours(0, 0, 0, 0);

  const slotDate = new Date(slot.date);
  const shift = slot.shift;

  const startHour = parseInt(shift.startTime?.split(':')[0] || '0');
  const startMin = parseInt(shift.startTime?.split(':')[1] || '0');
  const endHour = parseInt(shift.endTime?.split(':')[0] || '0');
  const endMin = parseInt(shift.endTime?.split(':')[1] || '0');

  if (
    isNaN(startHour) ||
    isNaN(startMin) ||
    isNaN(endHour) ||
    isNaN(endMin)
  )
    return false;

  const start = new Date(slotDate);
  start.setHours(startHour, startMin, 0, 0);

  const end = new Date(slotDate);
  end.setHours(endHour, endMin, 0, 0);

  // Overnight shift
  if (end < start) {
    end.setDate(end.getDate() + 1);
  }

  const dayStart = new Date(selectedDay);
  const dayEnd = new Date(selectedDay);
  dayEnd.setHours(23, 59, 59, 999);

  return !(start > dayEnd || end < dayStart);
}

// ---------- component ----------

const MyCalendar = observer(() => {
  const appState = useAppState();
  const teamSlots = appState.teamSlots;
  const visibleTeamSlots = useMemo(() => {
    const filteredUsernames = new Set(
      (appState.filteredUsers ?? [])
        .map((user) => user?.username)
        .filter(Boolean),
    );
    return (teamSlots ?? [])
      .filter(isVisibleOnHomepage)
      .filter(
        (slot) =>
          filteredUsernames.size === 0 ||
          (slot.users ?? []).some(
            (user) =>
              user?.username != null &&
              filteredUsernames.has(user.username),
          ),
      );
  }, [teamSlots, appState.filteredUsers]);
  const [combinedEvents, setCombinedEvents] = useState<CalendarEvent[]>([]);
  const [slotTask, setSlotTask] = useState<SlotTask | null>(null);
  const [slot, setSlot] = useState<PopulateSlot | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [typeOfShift, setTypeOfShift] = useState<string>('');
  const [selectedSlotData, setSelectedSlotData] = useState<SlotWithTasks | null>(null);
  const readonly = appState.userInfo?.role === 'readonly';

  const clearSelectedShift = useCallback(() => {
    setSelectedEvent(null);
    setSlot(null);
    setSlotTask(null);
    setSelectedSlotData(null);
  }, []);

  const handleDateRangeChange = (range: 'day' | 'week' | 'month') => {
    // Close any open shift card first.
    clearSelectedShift();
    appState.setDisplayType(range);
  };

  const handleSelectEvent = useCallback(
    async (event: CalendarEvent | PopulateSlot) => {
      const eventId = (event as CalendarEvent).originalId || event._id;
      if (!eventId) return;

      const slotData = appState.teamSlots?.find((s) => s._id === eventId);
      if (!slotData) return;

      setSlot(slotData);
      setSelectedEvent(event as CalendarEvent);
      setTypeOfShift(event.shift?.type ?? 'shift');

      const task = eventId ? (appState.slotTaskCache[eventId] ?? null) : null;
      setSelectedSlotData(
        slotData ? { slot: slotData, slotTask: task ?? null } : null,
      );
    },
    [appState.teamSlots, readonly],
  );

  // Tour-driven: open (or close, for null) a shift card via the shared UI store.
  useEffect(() => {
    if (calendarUIStore.tourShiftToken === 0) return;
    const slotId = calendarUIStore.tourShiftSlotId;
    if (!slotId) {
      setSelectedEvent(null);
      setSlot(null);
      setSlotTask(null);
      setSelectedSlotData(null);
      return;
    }
    const slotData = appState.teamSlots?.find(
      (s) => s._id?.toString() === slotId,
    );
    if (slotData) handleSelectEvent(slotData);
  }, [calendarUIStore.tourShiftToken]);

  // Whenever the view changes (display type or display config), drop any
  // selected shift so its modal/card cannot carry over into the next view.
  const prevViewRef = useRef({
    displayType: appState.displayType,
    displayConfig: appState.displayConfig,
  });
  useEffect(() => {
    const prev = prevViewRef.current;
    prevViewRef.current = {
      displayType: appState.displayType,
      displayConfig: appState.displayConfig,
    };
    if (
      prev.displayType !== appState.displayType ||
      prev.displayConfig !== appState.displayConfig
    ) {
      clearSelectedShift();
    }
  }, [
    appState.displayType,
    appState.displayConfig,
    clearSelectedShift,
  ]);

  // Auto-open current/closest slot for the selected day
  useEffect(() => {
    if (appState.displayType !== 'day' || combinedEvents.length === 0) return;
    if (selectedEvent) return;
    const eventToOpen = findDayEventToOpen(combinedEvents, appState.selectedDate);

    if (eventToOpen) {
      handleSelectEvent(eventToOpen);
    }
  }, [
    appState.displayType,
    appState.selectedDate,
    combinedEvents,
  ]);

  const handleCloseInlineModal = useCallback(() => {
    setSelectedSlotData(null);
  }, []);

  const handleCloseModal = () => {
    setSelectedEvent(null);
    setSlotTask(null);
  };

  // Keep the side panel open for overnight shifts that overlap the selected day
  useEffect(() => {
    if (
      selectedSlotData &&
      !isSlotVisibleOnSelectedDay(appState.selectedDate, selectedSlotData.slot)
    ) {
      setSelectedSlotData(null);
    }
  }, [appState.selectedDate, selectedSlotData]);

  const calendarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!appState.activeTeamId) return;
    appState.loadRange(appState.activeTeamId);
  }, [
    appState.activeTeamId,
    appState.filterStartDate,
    appState.filterEndDate,
    appState.loadRange,
  ]);

  // Build CalendarEvent[] from team slots
  useEffect(() => {
    setCombinedEvents(
      buildCalendarEvents(visibleTeamSlots, {
        selectedShiftTypes: appState.selectedShiftTypes,
        filteredUsers: appState.filteredUsers,
        displayPermission: appState.displayPermission,
        userInfo: appState.userInfo,
      }),
    );
  }, [
    visibleTeamSlots,
    appState.selectedShiftTypes,
    appState.filteredUsers,
    appState.displayPermission,
    appState.userInfo,
  ]);

  useEffect(() => {
    if (calendarRef.current) {
      const scrollContainer = calendarRef.current.querySelector(
        '.rbc-time-content',
      ) as HTMLElement;
      if (scrollContainer) {
        scrollContainer.scrollTop =
          scrollContainer.scrollHeight - scrollContainer.clientHeight;
      }
    }
  }, []);

  return (
    <div
      className={
        appState.displayType === 'day'
          ? 'separate-day-column day-view-page'
          : appState.bigCalendar
            ? `very-big-calendar${appState.displayConfig === 'byUser' ? ' bounded-page' : ''}`
            : `big-calendar${appState.displayConfig === 'byUser' ? ' bounded-page' : ''}`
      }
      ref={calendarRef}
      style={{ boxShadow: 'none' }}
    >
      <HomePageHeader
        onDateRangeChange={handleDateRangeChange}
        onDisplayConfigChange={clearSelectedShift}
      />

      {appState.displayConfig === 'calendar' && (
        <>
          {appState.displayType === 'week' && (
            <div className="scroll-in">
              <WeekTable
                events={combinedEvents}
                selectedDate={appState.selectedDate}
                onSelectEvent={handleSelectEvent}
              />
            </div>
          )}

          {appState.displayType === 'day' && (
            <div className="day-layout-container" data-tour="day-view">
              <div className="day-layout-left">
                <DayColumn
                  day={appState.selectedDate}
                  events={getEventsForDay(
                    appState.selectedDate,
                    combinedEvents,
                  )}
                  isToday={isToday(appState.selectedDate)}
                  onSelectEvent={handleSelectEvent}
                />
              </div>
              <div className="day-layout-right">
                <div className="day-layout-chat">
                  <NotificationModal
                    inline
                    open
                    date={appState.selectedDate}
                  />
                </div>
                <div className="day-layout-tasks">
                  {selectedSlotData ? (
                    <div className="inline-task-panel">
                      <TaskModal
                        slotTask={selectedSlotData.slotTask ?? null}
                        slot={selectedSlotData.slot}
                        userInfo={appState.userInfo}
                        typeOfShift={
                          selectedSlotData.slot.shift?.type ?? 'shift'
                        }
                        handleCloseModal={handleCloseInlineModal}
                      />
                    </div>
                  ) : (
                    <div className="inline-task-panel-empty">
                      <i className="bi bi-hand-index-thumb" />
                      <span>לחץ על משמרת כדי לראות משימות!</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {appState.displayType === 'month' && (
            <MonthViewCards
              currentDate={appState.selectedDate}
              events={combinedEvents}
            />
          )}
        </>
      )}

      {appState.displayConfig === 'byUser' && (
        <div className="scroll-in scroll-in-bounded">
          <NewDisplayUsers handleSelectEvent={handleSelectEvent} />
        </div>
      )}

      {appState.displayConfig === 'horizon' && (
        <div className="scroll-in">
          <AlignedDirectionShiftBoard
            type="shift"
            slots={visibleTeamSlots}
            date={appState.selectedDate}
            handleSelectEvent={handleSelectEvent}
          />
        </div>
      )}

      {appState.displayConfig === 'calendar' &&
        appState.displayType !== 'day' && (
        <ConfigProvider>
          <Modal
            width="25%"
            height="50%"
            open={selectedEvent !== null}
            footer={null}
            closable={false}
            onCancel={handleCloseModal}
          >
            <TaskModal
              slotTask={slotTask}
              slot={slot}
              userInfo={appState.userInfo}
              handleCloseModal={handleCloseModal}
              typeOfShift={typeOfShift}
            />
          </Modal>
        </ConfigProvider>
      )}
    </div>
  );
});

export default MyCalendar;