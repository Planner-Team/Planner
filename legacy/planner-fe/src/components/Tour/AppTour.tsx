import { useEffect, useRef, useState } from 'react';
import { driver, Driver, DriveStep } from 'driver.js';
import { notification } from 'antd';
import 'driver.js/dist/driver.css';
import './appTour.css';
import { useLocation, useNavigate } from 'react-router-dom';
import { observer } from 'mobx-react';
import { endOfDay, endOfWeek, isSameDay, startOfWeek } from 'date-fns';
import { useAppState } from '../../state/appState';
import { calendarUIStore } from '../../state/CalendarUIStore';
import { getAllTeamSlots } from '../../services/apiService';
import { PopulateSlot } from '../../utils/types';
import getUserDataForTeam from '../../utils/archiveState';
import { isActiveInDateRange } from '../../utils/isActiveInDateRange';
import TourEndModal from './TourEndModal';
import TourIntroModal from './TourIntroModal';
import {
  TOURS,
  TOUR_EVENT,
  TourStep,
  TourDef,
  TourAvailability,
  getTourSteps,
  getTourUserKey,
  isTourDone,
  markTourDone,
  prepareTour,
  setTourConfigAddingNew,
  scheduleTourStartOnPath,
  consumeScheduledTourStart,
  scheduleTourResume,
  clearTourResume,
  consumeTourResume,
} from './tourDefinitions';
import {
  ONBOARDING_COMPLETION_TEXT,
  ONBOARDING_PHASE_PATHS,
  OnboardingPhase,
  OnboardingRecord,
  getAssignOnboardingSteps,
  getConfigOnboardingSteps,
  getExcelTransitionOnboardingStep,
  getNextOnboardingPhase,
  getOnboardingRecord,
  getOnboardingShiftDefaults,
  markOnboardingDone,
  pickEligibleOnboardingUser,
  prefillOnboardingShift,
  requestOnboardingShiftSave,
  startOnboarding,
  updateOnboardingRecord,
  weekdayKey,
} from './onboardingTour';
import { assignUserToSlot } from '../../utils/assignUserToSlot';

const AUTO_START_DELAY_MS = 1200;
// Let a page react to TOUR_PREPARE_EVENT and re-render before driver measures
// the first step's target (the config tour resets its tab to "shifts").
const PREPARE_DELAY_MS = 150;

const PROTECTED_ROLES = [
  'teamLead',
  'admin',
  'departmentHead',
  'departmentLead',
  'readonlyLead',
];
const canOpenPath = (
  path: string,
  role?: string,
  permitTaskAssign?: boolean,
): boolean => {
  if (path.startsWith('/protected/')) {
    return role != null && PROTECTED_ROLES.includes(role);
  }
  if (path.startsWith('/taskAssigner/')) {
    return (
      (role != null && PROTECTED_ROLES.includes(role)) ||
      role === 'taskAssigner' ||
      permitTaskAssign === true
    );
  }
  return true;
};

/** First tour after `currentId` (in TOURS order) that this role can open. */
const getNextTourFor = (
  currentId: string,
  role?: string,
  permitTaskAssign?: boolean,
): { tour: TourDef; path: string } | undefined => {
  const idx = TOURS.findIndex((t) => t.id === currentId);
  if (idx === -1) return undefined;
  for (let i = idx + 1; i < TOURS.length; i++) {
    const tour = TOURS[i];
    if (tour.roles && (role == null || !tour.roles.includes(role))) continue;
    const path = tour.paths.find((p) => canOpenPath(p, role, permitTaskAssign));
    if (path) return { tour, path };
  }
  return undefined;
};

/**
 * Wait until a step's target is mounted and visible (modals mount and animate
 * in asynchronously). Resolves after a short settle delay so driver.js
 * measures the final rect.
 */
const waitForVisibleElement = (
  selector: string | undefined,
  isActive: () => boolean,
  timeout = 8000,
) =>
  new Promise<void>((resolve) => {
    if (!selector) {
      window.setTimeout(resolve, 150);
      return;
    }
    const started = Date.now();
    const tick = () => {
      if (!isActive()) {
        resolve();
        return;
      }
      const found = Array.from(document.querySelectorAll(selector)).some(
        (el) => (el as HTMLElement).getClientRects().length > 0,
      );
      if (found || Date.now() - started >= timeout) {
        window.setTimeout(resolve, 200);
        return;
      }
      window.setTimeout(tick, 50);
    };
    tick();
  });

/** Resolve true once `condition` holds, or false after `timeout` ms. */
const waitForCondition = (
  condition: () => boolean,
  timeout = 12000,
  stepMs = 100,
) =>
  new Promise<boolean>((resolve) => {
    if (condition()) {
      resolve(true);
      return;
    }
    const started = Date.now();
    const tick = () => {
      if (condition()) {
        resolve(true);
        return;
      }
      if (Date.now() - started >= timeout) {
        resolve(false);
        return;
      }
      window.setTimeout(tick, stepMs);
    };
    tick();
  });

const isTourShiftSlot = (slot: PopulateSlot) =>
  slot.shift?.type === 'shift' &&
  slot.shift?.isActive !== false &&
  !(slot.shift?.nonRecurring && (slot.users?.length ?? 0) === 0);

/**
 * Flash a click ripple on a control the tour "presses" on the user's behalf
 * (e.g. the "יום" range button before flipping to day view), so the change is
 * visibly tied to the button that causes it. Resolves once the click has had
 * time to register, just before the state change is applied.
 */
const hasVisible = (selector: string) =>
  Array.from(document.querySelectorAll(selector)).some(
    (el) => (el as HTMLElement).getClientRects().length > 0,
  );

/** The tour-opened shift card, excluding cards nested in the all-tasks modal. */
const hasVisibleTourShiftCard = () =>
  Array.from(document.querySelectorAll('[data-tour="task-modal"]')).some(
    (el) =>
      (el as HTMLElement).getClientRects().length > 0 &&
      !el.closest('.planner-tour-all-tasks-modal'),
  );

const onboardingNeedsConfigForm = (step?: TourStep) => {
  const actions = step?.before
    ? Array.isArray(step.before)
      ? step.before
      : [step.before]
    : [];
  return actions.some(
    (action) =>
      (action.type === 'config-add-shift' && action.value) ||
      action.type === 'onboarding-prefill-shift' ||
      action.type === 'onboarding-save-shift',
  );
};

const sleep = (ms: number) =>
  new Promise<void>((resolve) => window.setTimeout(resolve, ms));

const pulseClickOn = (selector: string, settleMs = 480) =>
  new Promise<void>((resolve) => {
    const el =
      (Array.from(document.querySelectorAll(selector)) as HTMLElement[]).find(
        (candidate) => candidate.getClientRects().length > 0,
      ) ?? null;
    if (!el) {
      resolve();
      return;
    }
    const rect = el.getBoundingClientRect();
    const pad = 4;
    const ring = document.createElement('div');
    ring.className = 'planner-tour-click-ring';
    ring.style.left = `${rect.left - pad}px`;
    ring.style.top = `${rect.top - pad}px`;
    ring.style.width = `${rect.width + pad * 2}px`;
    ring.style.height = `${rect.height + pad * 2}px`;

    const size = 120;
    const ripple = document.createElement('div');
    ripple.className = 'planner-tour-click-ripple';
    ripple.style.left = `${rect.left + rect.width / 2 - size / 2}px`;
    ripple.style.top = `${rect.top + rect.height / 2 - size / 2}px`;
    ripple.style.width = `${size}px`;
    ripple.style.height = `${size}px`;

    document.body.appendChild(ripple);
    document.body.appendChild(ring);
    window.setTimeout(() => {
      ring.remove();
      ripple.remove();
    }, 1150);
    window.setTimeout(resolve, settleMs);
  });

/**
 * Place the tour popover in one predictable spot per step type so it stops
 * jumping around the page:
 *  - modal steps: docked 16px beside the open modal, vertically centered
 *  - full-page steps (the board / day / month views): pinned top-center of
 *    the viewport, where driver.js would otherwise fall back to bottom-center
 *  - every other step: left where driver.js placed it, right beside the
 *    highlighted element
 */
const positionTourPopover = (activeElement?: HTMLElement | null) => {
  const popover = document.querySelector(
    '.planner-tour-popover',
  ) as HTMLElement | null;
  if (!popover) return;
  const active =
    activeElement ??
    (document.querySelector('.driver-active-element') as HTMLElement | null);
  if (!active || active.id === 'driver-dummy-element') return;
  const popWidth = popover.offsetWidth;
  const popHeight = popover.offsetHeight;
  const gap = 16;
  const margin = 16;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const modal = active.closest('.ant-modal') as HTMLElement | null;

  if (modal) {
    const content =
      (modal.querySelector('.ant-modal-content') as HTMLElement | null) ??
      modal;
    const modalRect = content.getBoundingClientRect();
    const leftSpace = modalRect.left;
    const rightSpace = vw - modalRect.right;
    const fitsLeft = leftSpace >= popWidth + gap;
    const fitsRight = rightSpace >= popWidth + gap;

    let left: number;
    if (fitsLeft && (!fitsRight || leftSpace >= rightSpace)) {
      left = modalRect.left - gap - popWidth;
    } else if (fitsRight) {
      left = modalRect.right + gap;
    } else {
      // No room on either side — hug the wider side and clamp on-screen.
      left =
        leftSpace >= rightSpace
          ? modalRect.left - gap - popWidth
          : modalRect.right + gap;
    }
    left = Math.max(margin, Math.min(left, vw - popWidth - margin));

    let top = modalRect.top + (modalRect.height - popHeight) / 2;
    top = Math.max(margin, Math.min(top, vh - popHeight - margin));

    popover.style.left = `${left}px`;
    popover.style.right = 'auto';
    popover.style.top = `${top}px`;
    popover.style.bottom = 'auto';
    return;
  }

  const targetRect = active.getBoundingClientRect();
  const isFullPage =
    targetRect.width >= vw * 0.6 && targetRect.height >= vh * 0.5;
  if (!isFullPage) return;

  const left = Math.max(
    margin,
    Math.min(Math.round((vw - popWidth) / 2), vw - popWidth - margin),
  );
  popover.style.left = `${left}px`;
  popover.style.right = 'auto';
  popover.style.top = `${margin}px`;
  popover.style.bottom = 'auto';
};

const AppTour = observer(() => {
  const appState = useAppState();
  const location = useLocation();
  const navigate = useNavigate();
  const driverRef = useRef<Driver | null>(null);
  const autoStartedTours = useRef<Set<string>>(new Set());
  const advancingRef = useRef(false);
  const completedRef = useRef(false);
  const showFinishedRef = useRef<(() => void) | null>(null);
  const pendingDriveRef = useRef<(() => void) | null>(null);
  const onboardingAbandonRef = useRef<(() => void) | null>(null);
  const [finishedTourId, setFinishedTourId] = useState<string | null>(null);
  const [onboardingDoneOpen, setOnboardingDoneOpen] = useState(false);
  const [introOpen, setIntroOpen] = useState(false);

  const startIntroTour = () => {
    const start = pendingDriveRef.current;
    pendingDriveRef.current = null;
    onboardingAbandonRef.current = null;
    setIntroOpen(false);
    if (start) start();
  };

  const closeIntro = () => {
    pendingDriveRef.current = null;
    setIntroOpen(false);
    const abandon = onboardingAbandonRef.current;
    onboardingAbandonRef.current = null;
    if (abandon) abandon();
  };

  const role = appState.userInfo?.role as string | undefined;
  const userKey = getTourUserKey(appState.userInfo);

  const nextTour = finishedTourId
    ? getNextTourFor(finishedTourId, role, appState.activeTeamPermitTaskAssign)
    : undefined;
  const finishedTour = finishedTourId
    ? TOURS.find((t) => t.id === finishedTourId)
    : undefined;

  const handleNextTour = () => {
    if (!nextTour) return;
    setFinishedTourId(null);
    scheduleTourStartOnPath(nextTour.path);
    navigate(nextTour.path);
  };

  const closeOverlays = () => {
    calendarUIStore.requestTourShift(null);
    calendarUIStore.requestTourAllTasks(null);
    calendarUIStore.setTourHighlightShift(null);
    calendarUIStore.setTourHighlightNote(null);
    calendarUIStore.setOnboardingTargetSlot(null);
    calendarUIStore.resetTourTaskState();
    calendarUIStore.setOpenModal(false);
  };

  /** Prefer a shift on the selected day that actually has tasks. */
  const pickTourSlotFrom = (allSlots: PopulateSlot[] | undefined) => {
    const slots = (allSlots ?? []).filter(isTourShiftSlot);
    const withTask = slots.filter((s) => {
      const id = s._id?.toString();
      return !!id && !!appState.slotTaskCache[id];
    });
    const withUsers = slots.filter((s) => (s.users?.length ?? 0) > 0);
    let pool = withTask.length ? withTask : slots;
    // Creating a task requires an expanded participant in the shift card.
    if (role === 'teamLead') {
      const poolWithUsers = pool.filter((s) => (s.users?.length ?? 0) > 0);
      if (poolWithUsers.length) pool = poolWithUsers;
      else if (withUsers.length) pool = withUsers;
    }
    const selected = new Date(appState.selectedDate);
    return pool.find((s) => isSameDay(new Date(s.date), selected)) ?? pool[0];
  };

  const pickTourSlot = () => pickTourSlotFrom(appState.teamSlots);

  /**
   * Slots in the week the tour will display (the tour forces week view), so
   * empty-state detection matches what the shift step can actually target,
   * regardless of the view the user happened to be in.
   */
  const fetchWeekSlots = async (): Promise<PopulateSlot[]> => {
    if (!appState.activeTeamId) return [];
    const selected = new Date(appState.selectedDate);
    try {
      const raw = await getAllTeamSlots({
        teamIds: [appState.activeTeamId],
        startDate: startOfWeek(selected),
        endDate: endOfWeek(selected),
        includeShiftTypes: appState.selectedShiftTypes,
        includeUsernames: appState.filteredUsernames,
        socketId: appState.socketId || undefined,
      });
      return (raw ?? []).map((slot: any) => ({
        ...slot,
        date: new Date(slot.date),
      }));
    } catch (err) {
      console.error(err);
      return [];
    }
  };

  /**
   * Assign users view shows a 14-day dateRange, so fetch that same range to
   * detect whether any visible user cell actually has an assigned slot.
   */
  const fetchAssignRangeSlots = async (): Promise<PopulateSlot[]> => {
    const range = appState.dateRange ?? [];
    if (!appState.activeTeamId || range.length === 0) return [];
    try {
      const raw = await getAllTeamSlots({
        teamIds: [appState.activeTeamId],
        startDate: range[0],
        endDate: endOfDay(range[range.length - 1]),
        includeShiftTypes: appState.selectedShiftTypes,
        includeUsernames: appState.filteredUsernames,
        socketId: appState.socketId || undefined,
      });
      return (raw ?? []).map((slot: any) => ({
        ...slot,
        date: new Date(slot.date),
      }));
    } catch (err) {
      console.error(err);
      return [];
    }
  };

  /**
   * True when at least one slot will render in a user cell on the assign
   * users view (same filters NewDisplayUsers/CellContainer apply).
   */
  const hasAssignedVisibleSlot = (
    slots: PopulateSlot[],
    taskAssign: boolean,
  ): boolean => {
    const range = appState.dateRange ?? [];
    const teamId = appState.activeTeamId ?? '';
    const relevantUsers = (appState.activeTeamUsers ?? []).filter(
      (user) =>
        user.active &&
        !getUserDataForTeam(user, teamId).archive &&
        (user.role === 'readonly' || user.role === 'teamLead') &&
        (!user.isonCall || isActiveInDateRange(user, range)) &&
        (appState.filteredUsers.length === 0 ||
          appState.filteredUsers.some(
            (filtered) => filtered.username === user.username,
          )),
    );
    const usersById = new Map(
      relevantUsers.map((user) => [String(user._id), user]),
    );
    if (usersById.size === 0) return false;

    return slots.some((slot) => {
      if (slot.shift?.archives) return false;
      if (taskAssign && slot.shift?.type !== 'chore') return false;
      const slotDate = new Date(slot.date);
      if (!range.some((date) => isSameDay(new Date(date), slotDate))) {
        return false;
      }
      return (slot.users ?? []).some((slotUser) => {
        const user = slotUser?._id
          ? usersById.get(String(slotUser._id))
          : undefined;
        if (!user) return false;
        if (!user.isonCall) return true;
        const userDates = user.activeDates?.find(
          (activeDate) => activeDate.team === teamId,
        )?.date;
        return (
          userDates?.some((date) => isSameDay(new Date(date), slotDate)) ??
          false
        );
      });
    });
  };

  /**
   * Which board the assign tour's board steps will show. On the users view the
   * "view shifts" toggle navigates high-level users to the shifts board and
   * everyone else to the chores board.
   */
  const getAssignBoardType = (
    pathname: string,
    role?: string,
  ): 'shift' | 'chore' | 'absence' => {
    if (pathname === '/protected/shifts') return 'shift';
    if (pathname === '/protected/absence') return 'absence';
    if (pathname === '/taskAssigner/chores') return 'chore';
    return role != null && PROTECTED_ROLES.includes(role) ? 'shift' : 'chore';
  };

  /**
   * Mirror AssignPage/ShiftBoard: existing slots in the visible 14-day range
   * plus (for shifts only) virtual cards from active recurring shift configs.
   */
  const getAssignBoardStats = (
    slots: PopulateSlot[],
    boardType: 'shift' | 'chore' | 'absence',
  ): { hasAssignSlot?: boolean; hasAssignUser?: boolean } => {
    const range = appState.dateRange ?? [];
    const inRange = (date: any) =>
      range.some((rangeDate) => isSameDay(new Date(rangeDate), new Date(date)));
    const boardSlots = slots.filter(
      (slot) =>
        slot.shift?.type === boardType &&
        !slot.shift?.archives &&
        inRange(slot.date),
    );
    if (boardSlots.length > 0) {
      return {
        hasAssignSlot: true,
        hasAssignUser: boardSlots.some((slot) => (slot.users?.length ?? 0) > 0),
      };
    }

    // Only shift boards synthesize cards from recurring config; chore and
    // absence boards render nothing until a slot row exists.
    if (boardType !== 'shift') {
      return { hasAssignSlot: false };
    }
    const shifts = appState.activeTeamShifts ?? [];
    if (shifts.length === 0) return {};

    const weekdays = new Set(
      range.map((date) =>
        new Date(date).toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase(),
      ),
    );
    const hasRecurringCard = shifts.some(
      (shift: any) =>
        shift.isActive &&
        !shift.archives &&
        !shift.nonRecurring &&
        (shift.daysOfWeek ?? []).some((day: string) => weekdays.has(day)),
    );
    return hasRecurringCard
      ? { hasAssignSlot: true, hasAssignUser: false }
      : { hasAssignSlot: false };
  };

  const loadShiftSlots = async () => {
    if (!appState.activeTeamId) return;
    try {
      await appState.fetchActiveTeamSlots();
    } catch (err) {
      console.error(err);
    }
  };

  /** Point the tour at the shift event we're about to open. */
  const highlightTourShift = async () => {
    await loadShiftSlots();
    const slot = pickTourSlot();
    calendarUIStore.setTourHighlightShift(slot?._id?.toString() ?? null);
  };

  const openTourShift = async () => {
    let slotId = calendarUIStore.tourHighlightSlotId;
    if (!slotId) {
      await loadShiftSlots();
      slotId = pickTourSlot()?._id?.toString() ?? null;
    }
    calendarUIStore.requestTourShift(slotId);
  };

  /**
   * Prefer a day in the displayed week that has tasks, then any day with
   * shifts in that week, falling back to the selected day. Staying inside the
   * displayed week guarantees its day header (and trigger) is rendered.
   */
  const pickBestTaskDate = (): Date => {
    const selected = new Date(appState.selectedDate);
    const weekStart = startOfWeek(selected);
    const weekEnd = endOfWeek(selected);
    const slots = appState.teamSlots ?? [];
    const datesWithTasks: Date[] = [];
    const allDates: Date[] = [];
    const seen = new Set<string>();
    slots.forEach((s) => {
      const d = new Date(s.date);
      if (d < weekStart || d > weekEnd) return;
      const key = d.toDateString();
      if (seen.has(key)) return;
      seen.add(key);
      allDates.push(d);
      const id = s._id?.toString();
      if (id && appState.slotTaskCache[id]) datesWithTasks.push(d);
    });
    const onSelected = (d: Date) => isSameDay(d, selected);
    return (
      datesWithTasks.find(onSelected) ??
      datesWithTasks[0] ??
      allDates.find(onSelected) ??
      allDates[0] ??
      selected
    );
  };

  const loadRange = async () => {
    if (!appState.activeTeamId) return;
    try {
      await appState.fetchActiveTeamSlots();
      await appState.loadRange(appState.activeTeamId);
    } catch (err) {
      console.error(err);
    }
  };

  /** Point the tour at the day-header button that opens AllTasksModal. */
  const highlightTourAllTasks = async () => {
    await loadRange();
    calendarUIStore.highlightTourAllTasks(pickBestTaskDate());
  };

  const openTourAllTasks = async () => {
    let date = calendarUIStore.tourAllTasksDate;
    if (!date) {
      await loadRange();
      date = pickBestTaskDate();
    }
    calendarUIStore.requestTourAllTasks(date);
  };

  const pickNotificationDate = (): Date => {
    const selected = new Date(appState.selectedDate);
    const inRange = (d: Date) =>
      (appState.dateRange ?? []).some((r) => isSameDay(new Date(r), d));
    const noteDates = (appState.notes ?? [])
      .filter((n) => n.date != null)
      .map((n) => new Date(n.date));
    
    return (
      noteDates.find(inRange) ??
      noteDates.find(
        (d) =>
          d.getMonth() === selected.getMonth() &&
          d.getFullYear() === selected.getFullYear(),
      ) ??
      selected
    );
  };

  /** Point the tour at the chat icon that opens NotificationModal. */
  const highlightTourNotification = () => {
    calendarUIStore.setTourHighlightNote(pickNotificationDate());
  };

  const openTourNotification = () => {
    const date =
      calendarUIStore.tourHighlightNoteDate ?? pickNotificationDate();
    calendarUIStore.setSelectedDateNote(date);
    calendarUIStore.setOpenModal(true);
  };

  const runBefore = async (step?: TourStep) => {
    if (!step?.before) return false;
    const list = Array.isArray(step.before) ? step.before : [step.before];
    for (const action of list) {
      switch (action.type) {
        case 'display-config':
          if (appState.displayConfig !== action.value) {
            await pulseClickOn(
              `[data-tour-config-option="${action.value}"]`,
            );
            appState.setDisplayConfig(action.value);
          }
          break;
        case 'display-type':
          if (appState.displayType !== action.value) {
            await pulseClickOn(`[data-tour-range-option="${action.value}"]`);
            appState.setDisplayType(action.value);
          }
          break;
        case 'close-overlays':
          closeOverlays();
          break;
        case 'highlight-shift':
          await highlightTourShift();
          break;
        case 'open-shift':
          if (!hasVisibleTourShiftCard()) {
            await pulseClickOn('[data-tour="tour-shift-event"]', 350);
          }
          await openTourShift();
          break;
        case 'expand-user':
          if (!hasVisible('[data-tour="tour-user-expanded"]')) {
            await pulseClickOn('[data-tour="tour-user-row"]', 350);
          }
          calendarUIStore.requestTourExpandUser();
          break;
        case 'add-task':
          if (
            action.open &&
            !hasVisible('[data-tour="tour-new-task-input"]')
          ) {
            await pulseClickOn('[data-tour="tour-add-task"]', 350);
          }
          calendarUIStore.requestTourAddTask(action.open);
          break;
        case 'highlight-all-tasks':
          await highlightTourAllTasks();
          break;
        case 'open-all-tasks':
         
          if (!hasVisible('.planner-tour-all-tasks-modal .ant-modal-content')) {
            await pulseClickOn('[data-tour="all-tasks-trigger"]', 350);
            await openTourAllTasks();
          }
          break;
        case 'highlight-notification':
          highlightTourNotification();
          break;
        case 'open-notification':
          if (
            !hasVisible('.planner-tour-notification-modal .ant-modal-content')
          ) {
            await pulseClickOn('[data-tour="notification-trigger"]', 350);
          }
          openTourNotification();
          break;
        case 'config-add-shift':
          if (action.value) {
            if (action.animate) {
              await pulseClickOn('[data-tour="config-new-btn"]', 300);
            }
            setTourConfigAddingNew(true, !!action.animate);
          } else {
            setTourConfigAddingNew(false);
          }
          break;
        case 'onboarding-prefill-shift': {
          // The new-shift card mounts asynchronously from React state; wait
          // for its form and effects before dispatching the prefill event.
          await waitForCondition(
            () =>
              hasVisible(
                '[data-tour="config-new-shift-form"] [data-tour="config-shift-edit-body"]',
              ),
            5000,
          );
          await sleep(150);
          const record = getOnboardingRecord(userKey, appState.activeTeamId);
          const defaults = getOnboardingShiftDefaults(
            new Date(appState.selectedDate),
          );
          prefillOnboardingShift({
            ...defaults,
            title: record?.shiftTitle ?? defaults.title,
            daysOfWeek: record?.shiftDay
              ? [record.shiftDay]
              : defaults.daysOfWeek,
          });
          await sleep(250);
          break;
        }
        case 'onboarding-save-shift': {
          const teamId = appState.activeTeamId;
          if (!teamId) throw new Error('onboarding: no active team');
          const record = getOnboardingRecord(userKey, teamId);
          const expectedTitle =
            record?.shiftTitle ??
            getOnboardingShiftDefaults(new Date(appState.selectedDate)).title;
          const findCreated = (shiftId?: string) =>
            (shiftId
              ? appState.activeTeamShifts.find(
                  (s) => s._id?.toString() === shiftId,
                )
              : undefined) ??
            appState.activeTeamShifts.find(
              (s) => !s.archives && s.title === expectedTitle,
            );
          if (!findCreated(record?.shiftId)) {
            requestOnboardingShiftSave();
          }
          const created = await waitForCondition(
            () => !!findCreated(record?.shiftId),
            20000,
            150,
          );
          if (!created) throw new Error('onboarding: shift was not created');
          const shift = findCreated(record?.shiftId);
          if (!shift?._id) throw new Error('onboarding: shift has no id');
          updateOnboardingRecord(userKey, teamId, {
            shiftId: shift._id.toString(),
            shiftTitle: shift.title,
            shiftDay: shift.daysOfWeek?.[0] ?? record?.shiftDay,
          });
          break;
        }
        case 'onboarding-mark-slot': {
          const teamId = appState.activeTeamId;
          if (!teamId) throw new Error('onboarding: no active team');
          const record = getOnboardingRecord(userKey, teamId);
          const ready = await waitForCondition(
            () =>
              appState.dateRange?.length === 14 &&
              appState.activeTeamShifts.length > 0,
            15000,
          );
          if (!ready) throw new Error('onboarding: assign board not ready');
          const shift =
            (record?.shiftId &&
              appState.activeTeamShifts.find(
                (s) => s._id?.toString() === record.shiftId,
              )) ||
            appState.activeTeamShifts.find(
              (s) => !s.archives && s.title === record?.shiftTitle,
            );
          if (!shift?._id) {
            throw new Error('onboarding: shift not found for assignment');
          }
          const dayKey = shift.daysOfWeek?.[0] ?? record?.shiftDay;
          const range = appState.dateRange ?? [];
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          const matches = range.filter(
            (date) => weekdayKey(new Date(date)) === dayKey,
          );
          const targetDate =
            matches.find((date) => new Date(date) >= today) ??
            matches[0] ??
            range[0];
          if (!targetDate) {
            throw new Error('onboarding: no assign date in range');
          }
          calendarUIStore.setOnboardingTargetSlot({
            shiftId: shift._id.toString(),
            date: targetDate.getTime(),
          });
          updateOnboardingRecord(userKey, teamId, {
            shiftId: shift._id.toString(),
            date: targetDate.toISOString(),
            shiftDay: dayKey,
          });
          const visible = await waitForCondition(
            () =>
              hasVisible('[data-tour-target-slot="true"]'),
            12000,
          );
          if (!visible) {
            throw new Error('onboarding: target slot card not rendered');
          }
          const targetEl = (
            Array.from(
              document.querySelectorAll('[data-tour-target-slot="true"]'),
            ) as HTMLElement[]
          ).find((el) => el.getClientRects().length > 0);
          targetEl?.scrollIntoView({
            behavior: 'auto',
            block: 'center',
            inline: 'center',
          });
          await sleep(250);
          break;
        }
        case 'onboarding-assign-user': {
          const teamId = appState.activeTeamId;
          if (!teamId) throw new Error('onboarding: no active team');
          const record = getOnboardingRecord(userKey, teamId);
          if (!record?.shiftId || !record?.date) {
            throw new Error('onboarding: missing shift/date for assignment');
          }
          const targetDate = new Date(record.date);
          if (!appState.activeTeamUsers?.length) {
            try {
              await appState.fetchActiveTeamUsers();
            } catch (err) {
              console.error(err);
            }
          }
          const findSlot = () =>
            appState.teamSlots.find(
              (slot) =>
                slot.shift?._id?.toString() === record.shiftId &&
                isSameDay(new Date(slot.date), targetDate),
            );
          const existingSlot = findSlot();
          if (existingSlot && (existingSlot.users?.length ?? 0) > 0) {
            if (!record.assignedUserId) {
              updateOnboardingRecord(userKey, teamId, {
                assignedUserId: existingSlot.users[0]?._id?.toString(),
              });
            }
            break;
          }
          const user = pickEligibleOnboardingUser(
            appState.activeTeamUsers,
            teamId,
            targetDate,
          );
          if (!user) {
            notification.warning({
              message: 'לא נמצא עובד זמין לשיבוץ',
              description: 'אפשר לשייך עובד למשמרת ידנית במסך השיבוצים.',
            });
            break;
          }
          const shift = appState.activeTeamShifts.find(
            (s) => s._id?.toString() === record.shiftId,
          );
          if (!shift) {
            throw new Error('onboarding: shift missing during assignment');
          }
          let target = existingSlot;
          if (!target) {
            const { team, ...rest } = shift;
            target = {
              shift: {
                ...rest,
                team: appState.myTeams.filter((t) =>
                  (shift.team ?? []).includes(t._id),
                ),
              } as any,
              users: [],
              date: targetDate,
              teamLeadNote: '',
            };
          }
          await assignUserToSlot(appState, target, user);
          try {
            await appState.fetchActiveTeamSlots();
          } catch (err) {
            console.error(err);
          }
          const verified = await waitForCondition(
            () =>
              !!findSlot()?.users?.some(
                (u: any) => u._id?.toString() === user._id?.toString(),
              ),
            12000,
            150,
          );
          if (!verified) {
            throw new Error('onboarding: assignment was not verified');
          }
          updateOnboardingRecord(userKey, teamId, {
            assignedUserId: user._id?.toString(),
          });
          break;
        }
        case 'click': {
          if (action.skipIfPaths?.includes(window.location.pathname)) break;

          const target = (
            Array.from(
              document.querySelectorAll(action.selector),
            ) as HTMLElement[]
          ).find((candidate) => candidate.getClientRects().length > 0);
          if (!target || (target as HTMLButtonElement).disabled) break;
          const pathBefore = window.location.pathname;
          if (action.resumeStepId) scheduleTourResume(action.resumeStepId);
          await pulseClickOn(action.selector, 350);
          target.click();
          await new Promise<void>((resolve) =>
            window.setTimeout(resolve, 300),
          );
          if (window.location.pathname === pathBefore) clearTourResume();
          break;
        }
        case 'scroll-to': {
          
          const target = document.querySelector(
            action.selector,
          ) as HTMLElement | null;
          if (target) {
            target.scrollIntoView({
              behavior: 'auto',
              block: 'center',
              inline: 'center',
            });
            await new Promise<void>((resolve) =>
              window.setTimeout(resolve, 150),
            );
          }
          break;
        }
      }
    }
    return true;
  };

  const advance = async (
    driverObj: Driver,
    steps: DriveStep[],
    delta: 1 | -1,
  ) => {
    if (advancingRef.current) return;
    const idx = driverObj.getActiveIndex() ?? (delta === 1 ? -1 : 1);
    const target = steps[idx + delta] as TourStep | undefined;
    // Close the transient "new shift" form before each move; a step that
    // needs it open re-opens it through its own `before` action. During
    // onboarding the form must stay mounted from prefill to save.
    const onboardingActive =
      getOnboardingRecord(userKey, appState.activeTeamId)?.status === 'active';
    if (!(onboardingActive && onboardingNeedsConfigForm(target))) {
      setTourConfigAddingNew(false);
    }
    if (!target) {
      if (delta === 1) {
        completedRef.current = true;
        // Close any page modal (home page ends on the notification modal) and
        // show the completion modal before tearing down driver so it opens
        // even if destroy/onDestroyed doesn't run or throws.
        closeOverlays();
        showFinishedRef.current?.();
        driverObj.destroy();
      }
      return;
    }
    if (!target.before) {
      if (delta === 1) driverObj.moveNext();
      else driverObj.movePrevious();
      return;
    }
    advancingRef.current = true;
    try {
      await runBefore(target);
      const selector =
        typeof target.element === 'string' ? target.element : undefined;
      await waitForVisibleElement(selector, () => driverObj.isActive());
      if (!driverObj.isActive()) return;
      if (delta === 1) driverObj.moveNext();
      else driverObj.movePrevious();
    } catch (err) {
      console.error('Tour step action failed:', err);
      notification.error({
        message: 'לא הצלחנו להשלים את השלב בסיור',
        description: 'אפשר לסגור את הסיור ולהשלים את הפעולה ידנית.',
      });
    } finally {
      advancingRef.current = false;
    }
  };

  useEffect(() => {
    const tour = TOURS.find(
      (t) =>
        t.paths.includes(location.pathname) &&
        (!t.roles || (role != null && t.roles.includes(role))),
    );
    if (!tour) return undefined;

    const initialView = {
      displayConfig: appState.displayConfig,
      displayType: appState.displayType,
      selectedDate: appState.selectedDate,
    };
    let cancelled = false;
    let tourRan = false;
    let destroyedHandled = false;
    let manualRequested = false;
    let driverObj: Driver | null = null;
    let onKey: ((e: KeyboardEvent) => void) | null = null;
    let autoStartTimer: number | undefined;
    let prepareTimer: number | undefined;
    let launchTour: ((withIntro?: boolean) => void) | undefined;
    const scheduledStart = consumeScheduledTourStart(location.pathname);
    completedRef.current = false;
    setFinishedTourId(null);

    const onManualStart = () => {
      if (driverObj?.isActive()) return;
      manualRequested = true;
      if (driverObj && launchTour) {
        tourRan = true;
        launchTour(true);
      }
    };
    window.addEventListener(TOUR_EVENT, onManualStart);

    const setup = async () => {
      let onboardingPhase: OnboardingPhase | null = null;
      let onboardingRecord: OnboardingRecord | null = null;
      let onboardingHandedOff = false;
      let onboardingCompleted = false;
      let onboardingTeamId: string | null = null;

      // Team-lead first-run onboarding: decide whether this page should run
      // the onboarding flow, resume/redirect it, or fall through to the
      // regular per-page tours.
      if (role === 'teamLead') {
        const hasTeam = await waitForCondition(
          () => cancelled || appState.activeTeamId != null,
        );
        if (cancelled) return;
        onboardingTeamId = appState.activeTeamId;
        let record = onboardingTeamId
          ? getOnboardingRecord(userKey, onboardingTeamId)
          : null;
        if (record?.status === 'active') {
          const phasePath = ONBOARDING_PHASE_PATHS[record.phase];
          if (location.pathname === phasePath) {
            onboardingPhase = record.phase;
            onboardingRecord = record;
          } else if (
            location.pathname === ONBOARDING_PHASE_PATHS.home &&
            record.phase !== 'home'
          ) {
            // Reload on the landing page while onboarding is unfinished.
            navigate(phasePath);
            return;
          } else {
            // Mid-onboarding navigation elsewhere: stay silent until the user
            // comes back to the phase path.
            return;
          }
        } else if (!record && hasTeam && onboardingTeamId) {
          let shiftsLoaded = true;
          try {
            await appState.fetchActiveTeamShifts();
          } catch (err) {
            console.error(err);
            shiftsLoaded = false;
          }
          if (cancelled || !shiftsLoaded) return;
          const shifts = appState.activeTeamShifts ?? [];
          const hasUsableShift = shifts.some(
            (s) => !s.archives && s.isActive !== false,
          );
          if (!hasUsableShift) {
            const defaults = getOnboardingShiftDefaults(
              new Date(appState.selectedDate),
            );
            startOnboarding(userKey, onboardingTeamId, {
              title: defaults.title,
              day: defaults.daysOfWeek[0],
            });
            if (cancelled) return;
            if (location.pathname !== ONBOARDING_PHASE_PATHS.config) {
              navigate(ONBOARDING_PHASE_PATHS.config);
              return;
            }
            record = getOnboardingRecord(userKey, onboardingTeamId);
            onboardingPhase = record?.phase ?? 'config';
            onboardingRecord = record;
          } else {
            // Existing team with shifts: never auto-start onboarding again.
            markOnboardingDone(userKey, onboardingTeamId);
          }
        }
      }

      // Mainpage steps depend on loaded team data; wait for the active team,
      // then peek at the week the tour displays so empty states resolve to
      // fallback steps that still point at the item's location.
      let availability: TourAvailability | undefined;
      if (tour.id === 'mainpage') {
        const hasTeam = await waitForCondition(
          () => cancelled || appState.activeTeamId != null,
        );
        if (cancelled) return;
        const weekSlots = hasTeam ? await fetchWeekSlots() : [];
        if (cancelled) return;
        availability = {
          hasShift: !!pickTourSlotFrom(weekSlots),
          hasShiftWithUsers: weekSlots
            .filter(isTourShiftSlot)
            .some((s) => (s.users?.length ?? 0) > 0),
        };
      } else if (!onboardingPhase && tour.id === 'assign') {
        const hasTeam = await waitForCondition(
          () =>
            cancelled ||
            (appState.activeTeamId != null &&
              appState.dateRange?.length === 14),
        );
        if (cancelled) return;
        const rangeSlots = hasTeam ? await fetchAssignRangeSlots() : [];
        if (cancelled) return;
        const boardType = getAssignBoardType(location.pathname, role);
        const boardStats = getAssignBoardStats(rangeSlots, boardType);
        availability = {
          hasShift: false,
          hasShiftWithUsers: false,
          hasUsersCellSlot: hasAssignedVisibleSlot(
            rangeSlots,
            location.pathname.startsWith('/taskAssigner/'),
          ),
          hasAssignSlot: boardStats.hasAssignSlot,
          hasAssignUser: boardStats.hasAssignUser,
        };
      }

      // custom fields so driver.js receives plain DriveStep objects.
      let steps: DriveStep[];
      if (onboardingPhase === 'config') {
        steps = getConfigOnboardingSteps();
      } else if (onboardingPhase === 'assign') {
        steps = getAssignOnboardingSteps();
      } else if (onboardingPhase === 'excel') {
        steps = [
          ...getTourSteps(
            tour,
            location.pathname,
            role,
            availability,
            appState.myTeams?.length ?? 0,
          ),
          getExcelTransitionOnboardingStep(),
        ];
      } else {
        steps = getTourSteps(
          tour,
          location.pathname,
          role,
          availability,
          appState.myTeams?.length ?? 0,
        );
      }
      const resumeId = consumeTourResume();
      if (steps.length === 0) return;

      let goForwardFromLastStep: () => void = () => {};
      const driverInstance = driver({
        steps,
        nextBtnText: 'הבא',
        prevBtnText: 'הקודם',
        doneBtnText: 'סיום',
        progressText: '{{current}} מתוך {{total}}',
        showProgress: true,
        showButtons: ['next', 'previous', 'close'],
        allowClose: true,
        overlayColor: 'rgba(4, 20, 26, 0.6)',
        smoothScroll: true,
        animate: false,
        popoverClass: 'planner-tour-popover',
       
        allowKeyboardControl: false,
        onPopoverRender: () => {
          window.requestAnimationFrame(() => positionTourPopover());
        },
        onHighlighted: (element) => {
          tourRan = true;
          positionTourPopover(
            element instanceof HTMLElement ? element : null,
          );
      
          if (
            element instanceof HTMLElement &&
            element.matches('[data-tour="tour-new-task-input"]')
          ) {
            element.querySelector('input')?.focus();
          }
        },
        onNextClick: () => {
          if (driverInstance.isLastStep()) {
            goForwardFromLastStep();
            return;
          }
          void advance(driverInstance, steps, 1);
        },
        onPrevClick: () => {
          void advance(driverInstance, steps, -1);
        },
        onDestroyed: () => {
          if (destroyedHandled) return;
          destroyedHandled = true;
          if (onboardingPhase) {
            if (onboardingHandedOff) return;
            if (onboardingTeamId) {
              markOnboardingDone(userKey, onboardingTeamId);
            }
            setTourConfigAddingNew(false);
            if (onboardingCompleted && tourRan) {
              // The onboarding flow covered all four pages; don't surprise the
              // user with the regular per-page tours afterward.
              markTourDone('config', userKey);
              markTourDone('assign', userKey);
              markTourDone('excel', userKey);
              markTourDone('mainpage', userKey);
            }
            if (!tourRan && !onboardingCompleted) return;
            closeOverlays();
            if (tourRan) {
              appState.setDisplayConfig(initialView.displayConfig);
              appState.selectedDate = initialView.selectedDate;
              if (appState.displayType !== initialView.displayType) {
                appState.setDisplayType(initialView.displayType);
              }
            }
            return;
          }
          const completed = completedRef.current;
          // Open the completion screen immediately, before restoring page view
          // state so a heavy page re-render can't delay the modal appearing.
          if (completed && tourRan) setFinishedTourId(tour.id);
          setTourConfigAddingNew(false);
          if (!tourRan) return;
          closeOverlays();
          appState.setDisplayConfig(initialView.displayConfig);
          appState.selectedDate = initialView.selectedDate;

          if (appState.displayType !== initialView.displayType) {
            appState.setDisplayType(initialView.displayType);
          }
          markTourDone(tour.id, userKey);
        },
      });
      driverObj = driverInstance;
      driverRef.current = driverInstance;
      showFinishedRef.current = () => setFinishedTourId(tour.id);

      // Kick off the tour: let the page reset local UI the steps depend on,
      // then drive after React commits so driver measures the right element.
      launchTour = (withIntro = false) => {
        if (driverInstance.isActive() || pendingDriveRef.current) return;
        // A finished/closed tour may be restarted from the sidebar button on
        // the same page - reset the per-run guards first.
        destroyedHandled = false;
        completedRef.current = false;
        setFinishedTourId(null);
        pendingDriveRef.current = () => {
          if (cancelled || destroyedHandled || driverInstance.isActive()) return;
          prepareTour();
          window.clearTimeout(prepareTimer);
          prepareTimer = window.setTimeout(() => {
            if (!cancelled && !destroyedHandled && !driverInstance.isActive()) {
              driverInstance.drive();
            }
          }, PREPARE_DELAY_MS);
        };
        // Explain keyboard navigation at the start of a tour, but not when
        // moving between pages in the same tour sequence.
        if (withIntro) {
          setIntroOpen(true);
          return;
        }
        const start = pendingDriveRef.current;
        pendingDriveRef.current = null;
        start();
      };

      goForwardFromLastStep = () => {
        if (onboardingPhase) {
          const nextPhase = getNextOnboardingPhase(onboardingPhase);
          if (nextPhase) {
            onboardingHandedOff = true;
            if (onboardingTeamId) {
              updateOnboardingRecord(userKey, onboardingTeamId, {
                phase: nextPhase,
              });
            }
            if (nextPhase === 'home') {
              const latest = onboardingTeamId
                ? getOnboardingRecord(userKey, onboardingTeamId)
                : null;
              if (latest?.date) {
                appState.setSelectedDate([new Date(latest.date)]);
              }
            }
            if (onboardingPhase === 'assign') {
              calendarUIStore.setOnboardingTargetSlot(null);
            }
            driverInstance.destroy();
            navigate(ONBOARDING_PHASE_PATHS[nextPhase]);
            return;
          }
          onboardingCompleted = true;
          completedRef.current = true;
          closeOverlays();
          setOnboardingDoneOpen(true);
          driverInstance.destroy();
          return;
        }
        completedRef.current = true;
        closeOverlays();
        showFinishedRef.current?.();
        driverInstance.destroy();
      };

      if (onboardingPhase) {
        onboardingAbandonRef.current = () => {
          if (onboardingTeamId) {
            markOnboardingDone(userKey, onboardingTeamId);
          }
          setTourConfigAddingNew(false);
          closeOverlays();
          driverInstance.destroy();
        };
      } else {
        onboardingAbandonRef.current = null;
      }

      onKey = (e: KeyboardEvent) => {
        if (!driverInstance.isActive()) return;
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.key === 'Enter') {
          e.preventDefault();
          if (driverInstance.isLastStep()) {
            // Opening the completion modal renders synchronously inside this
            // event; stop propagation so its own Enter listener doesn't
            // immediately "click" the primary button (קדימה / סיום).
            e.stopImmediatePropagation();
            goForwardFromLastStep();
            return;
          }
          void advance(driverInstance, steps, 1);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          if (e.repeat) return;
          if (driverInstance.isLastStep()) {
            e.stopImmediatePropagation();
            goForwardFromLastStep();
            return;
          }
          void advance(driverInstance, steps, 1);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          if (!e.repeat) void advance(driverInstance, steps, -1);
        } else if (e.key === 'Escape') {
          e.preventDefault();
          driverInstance.destroy();
        }
      };
      // Capture phase so arrows still navigate when a step focused an input
      // or a modal (e.g. the new-task field) owns focus.
      window.addEventListener('keydown', onKey, true);

      if (onboardingPhase) {
        consumeTourResume();
        const first = steps[0] as TourStep | undefined;
        const firstSelector =
          typeof first?.element === 'string' ? first.element : undefined;
        const startOnboardingTour = async () => {
          await waitForVisibleElement(
            firstSelector,
            () => !cancelled && !destroyedHandled,
            10000,
          );
          if (cancelled || destroyedHandled) return;
          tourRan = true;
          if (
            onboardingPhase === 'config' &&
            onboardingRecord &&
            !onboardingRecord.started
          ) {
            if (onboardingTeamId) {
              onboardingRecord =
                updateOnboardingRecord(userKey, onboardingTeamId, {
                  started: true,
                }) ?? onboardingRecord;
            }
            launchTour?.(true);
          } else {
            launchTour?.(false);
          }
        };
        void startOnboardingTour();
        return;
      }

      if (resumeId) {
        const resumeIndex = steps.findIndex(
          (step) => (step as TourStep).id === resumeId,
        );
        if (resumeIndex >= 0) {
          tourRan = true;
          driverInstance.drive(resumeIndex);
          return;
        }
      }

      if (manualRequested) {
        if (!driverInstance.isActive()) {
          tourRan = true;
          launchTour(true);
        }
        return;
      }

      if (scheduledStart) {
        tourRan = true;
        markTourDone(tour.id, userKey);
        launchTour(false);
        return;
      }

      
      if (
        role != null &&
        tour.autoStartRoles?.includes(role) &&
        !isTourDone(tour.id, userKey) &&
        !autoStartedTours.current.has(`${tour.id}:${userKey}`)
      ) {
        autoStartedTours.current.add(`${tour.id}:${userKey}`);
        const first = steps[0] as TourStep;
        const firstSelector =
          typeof first.element === 'string' ? first.element : undefined;
        const startWhenReady = (attempt = 0) => {
          if (cancelled || driverInstance.isActive()) return;
          const targetReady =
            !firstSelector ||
            Array.from(document.querySelectorAll(firstSelector)).some(
              (el) => (el as HTMLElement).getClientRects().length > 0,
            );
          if (appState.activeTeamId && targetReady) {
            tourRan = true;
           
            markTourDone(tour.id, userKey);
            launchTour?.(true);
            return;
          }
          if (attempt < 50) {
            autoStartTimer = window.setTimeout(
              () => startWhenReady(attempt + 1),
              300,
            );
          }
        };
        autoStartTimer = window.setTimeout(
          () => startWhenReady(),
          AUTO_START_DELAY_MS,
        );
      }
    };
    void setup();

    return () => {
      cancelled = true;
      pendingDriveRef.current = null;
      setIntroOpen(false);
      window.clearTimeout(autoStartTimer);
      window.clearTimeout(prepareTimer);
      if (onKey) window.removeEventListener('keydown', onKey, true);
      window.removeEventListener(TOUR_EVENT, onManualStart);
      showFinishedRef.current = null;
      onboardingAbandonRef.current = null;
      driverObj?.destroy();
    };
  }, [location.pathname, role, appState.userInfo?._id, userKey]);

  return (
    <>
      <TourIntroModal
        open={introOpen}
        onStart={startIntroTour}
        onClose={closeIntro}
      />
      <TourEndModal
        open={finishedTourId !== null}
        onClose={() => setFinishedTourId(null)}
        text={finishedTour?.completionText}
        nextTitle={nextTour?.tour.title}
        onNext={nextTour ? handleNextTour : undefined}
      />
      <TourEndModal
        open={onboardingDoneOpen}
        onClose={() => setOnboardingDoneOpen(false)}
        text={ONBOARDING_COMPLETION_TEXT}
      />
    </>
  );
});

export default AppTour;
