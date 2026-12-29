import { isSameDay } from 'date-fns';
import { TourStep } from './tourDefinitions';
import getUserDataForTeam from '../../utils/archiveState';
import { PopulateUser } from '../../utils/types';

/**
 * Team-lead onboarding flow (auto-perform).
 *
 * A brand-new teamLead (team with no shifts yet) is walked through four pages
 * in order: Settings → Assign → Excel → Home. The tour itself creates the
 * first shift and assigns a user to it so the remaining pages (and their
 * regular tours) have data instead of empty states.
 */

export type OnboardingPhase = 'config' | 'assign' | 'excel' | 'home';

export const ONBOARDING_PHASE_ORDER: OnboardingPhase[] = [
  'config',
  'assign',
  'excel',
  'home',
];

export const ONBOARDING_PHASE_PATHS: Record<OnboardingPhase, string> = {
  config: '/protected/config',
  assign: '/protected/shifts',
  excel: '/protected/excel',
  home: '/',
};

export type OnboardingShiftValues = {
  title: string;
  color: string;
  startTime: string;
  endTime: string;
  isFullDay: boolean;
  daysOfWeek: string[];
  notes: string;
  staffing: number;
  nonRecurring: boolean;
};

export type OnboardingRecord = {
  status: 'active' | 'done';
  phase: OnboardingPhase;
  /** Intro modal has been shown for this run. */
  started?: boolean;
  /** Shift created by the onboarding tour. */
  shiftId?: string;
  shiftTitle?: string;
  shiftDay?: string;
  /** Date (ISO) the tour assigns the user to. */
  date?: string;
  /** User assigned by the onboarding tour. */
  assignedUserId?: string;
};

export const ONBOARDING_SHIFT_PREFILL_EVENT =
  'planner:onboarding-prefill-shift';
export const ONBOARDING_SHIFT_SAVE_EVENT = 'planner:onboarding-save-shift';

export const prefillOnboardingShift = (values: OnboardingShiftValues) =>
  window.dispatchEvent(
    new CustomEvent<OnboardingShiftValues>(ONBOARDING_SHIFT_PREFILL_EVENT, {
      detail: values,
    }),
  );

export const requestOnboardingShiftSave = () =>
  window.dispatchEvent(new Event(ONBOARDING_SHIFT_SAVE_EVENT));

export const DEFAULT_ONBOARDING_SHIFT_TITLE = 'משמרת ראשונה';

export const ONBOARDING_COMPLETION_TEXT =
  'מעולה — יצרתם את המשמרת הראשונה, שיבצתם עובד, וראיתם את השיבוץ באקסל ובעמוד הבית.';

const WEEKDAYS = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
];

export const weekdayKey = (date: Date) => WEEKDAYS[new Date(date).getDay()];

export const getOnboardingShiftDefaults = (
  anchorDate: Date,
): OnboardingShiftValues => ({
  title: DEFAULT_ONBOARDING_SHIFT_TITLE,
  color: '#26bfbf',
  startTime: '08:00',
  endTime: '16:00',
  isFullDay: false,
  daysOfWeek: [weekdayKey(anchorDate)],
  notes: '',
  staffing: 1,
  nonRecurring: false,
});

const onboardingStorageKey = (userKey: string, teamId: string) =>
  `planner-teamlead-onboarding-v1-${userKey}-${teamId}`;

// Fallback so the multi-page flow still works if localStorage is unavailable.
const memoryOnboardingRecords = new Map<string, OnboardingRecord>();

export const getOnboardingRecord = (
  userKey: string,
  teamId: string | null | undefined,
): OnboardingRecord | null => {
  if (!teamId) return null;
  const key = onboardingStorageKey(userKey, teamId);
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as OnboardingRecord;
      if (parsed && (parsed.status === 'active' || parsed.status === 'done')) {
        return parsed;
      }
    }
  } catch {
    // fall through to the in-memory copy
  }
  return memoryOnboardingRecords.get(key) ?? null;
};

export const saveOnboardingRecord = (
  userKey: string,
  teamId: string,
  record: OnboardingRecord,
) => {
  const key = onboardingStorageKey(userKey, teamId);
  memoryOnboardingRecords.set(key, record);
  try {
    localStorage.setItem(key, JSON.stringify(record));
  } catch {
    // Storage can be unavailable (private mode); the in-memory flow still runs.
  }
};

export const updateOnboardingRecord = (
  userKey: string,
  teamId: string,
  patch: Partial<OnboardingRecord>,
): OnboardingRecord | null => {
  const current = getOnboardingRecord(userKey, teamId);
  if (!current) return null;
  const next = { ...current, ...patch };
  saveOnboardingRecord(userKey, teamId, next);
  return next;
};

export const startOnboarding = (
  userKey: string,
  teamId: string,
  defaults: { title?: string; day?: string } = {},
): OnboardingRecord => {
  const record: OnboardingRecord = {
    status: 'active',
    phase: 'config',
    started: false,
    shiftTitle: defaults.title ?? DEFAULT_ONBOARDING_SHIFT_TITLE,
    shiftDay: defaults.day ?? weekdayKey(new Date()),
  };
  saveOnboardingRecord(userKey, teamId, record);
  return record;
};

export const markOnboardingDone = (userKey: string, teamId: string) => {
  const current = getOnboardingRecord(userKey, teamId);
  saveOnboardingRecord(userKey, teamId, {
    ...(current ?? {}),
    status: 'done',
    phase: current?.phase ?? 'home',
  });
};

export const getOnboardingPhaseForPath = (
  pathname: string,
): OnboardingPhase | null => {
  if (pathname === ONBOARDING_PHASE_PATHS.config) return 'config';
  if (pathname === ONBOARDING_PHASE_PATHS.assign) return 'assign';
  if (pathname === ONBOARDING_PHASE_PATHS.excel) return 'excel';
  if (pathname === ONBOARDING_PHASE_PATHS.home) return 'home';
  return null;
};

export const getNextOnboardingPhase = (
  phase: OnboardingPhase,
): OnboardingPhase | null => {
  const index = ONBOARDING_PHASE_ORDER.indexOf(phase);
  if (index === -1 || index >= ONBOARDING_PHASE_ORDER.length - 1) return null;
  return ONBOARDING_PHASE_ORDER[index + 1];
};

/**
 * Pick a user the tour can assign: active, non-archived team member, role
 * teamLead/readonly, preferring a non-onCall worker (onCall are blocked on
 * days outside their activeDates).
 */
export const pickEligibleOnboardingUser = (
  activeTeamUsers: PopulateUser[],
  activeTeamId: string | null,
  date: Date,
): PopulateUser | null => {
  const eligible = (activeTeamUsers ?? []).filter((user) => {
    if (!user || !user.active) return false;
    if (getUserDataForTeam(user, activeTeamId ?? '').archive) return false;
    if (user.role !== 'teamLead' && user.role !== 'readonly') return false;
    if (user.isonCall) {
      return (user.activeDates ?? []).some((activeDate: any) =>
        (activeDate.date ?? []).some((d: any) =>
          isSameDay(new Date(d), date),
        ),
      );
    }
    return true;
  });
  return (
    eligible.find((user) => user.role === 'readonly' && !user.isonCall) ??
    eligible.find((user) => !user.isonCall) ??
    eligible[0] ??
    null
  );
};

/** A centered hand-off step at the end of a phase. */
export const getOnboardingTransitionStep = (
  title: string,
  description: string,
): TourStep => ({
  id: `onboarding-transition-${title}`,
  popover: { title, description },
});

export const getConfigOnboardingSteps = (): TourStep[] => [
  {
    id: 'onboarding-config-intro',
    element: '[data-tour="config-main-tabs"]',
    popover: {
      title: 'הגדרות הצוות',
      description:
        'כאן מגדירים את המשמרות של הצוות. נתחיל ביצירת המשמרת הראשונה שלכם.',
    },
  },
  {
    id: 'onboarding-config-new',
    element: '[data-tour="config-new-btn"]',
    before: { type: 'config-add-shift', value: true, animate: true },
    popover: {
      title: 'יצירת משמרת ראשונה',
      description:
        'כפתור הפלוס פותח כרטיס משמרת חדש. נמלא ונשמור אותו יחד.',
    },
  },
  {
    id: 'onboarding-config-fields',
    element:
      '[data-tour="config-new-shift-form"] [data-tour="config-shift-edit-body"]',
    before: [
      { type: 'config-add-shift', value: true },
      { type: 'onboarding-prefill-shift' },
    ],
    popover: {
      title: 'פרטי המשמרת',
      description:
        'מילאנו עבורכם משמרת בוקר קבועה ליום הנוכחי: שם, שעות, יום וכוח אדם. אפשר לערוך כל שדה, ואנחנו נשמור על ברירת המחדל.',
    },
  },
  {
    id: 'onboarding-config-save',
    element:
      '[data-tour="config-new-shift-form"] [data-tour="config-shift-save"]',
    before: { type: 'config-add-shift', value: true },
    popover: {
      title: 'שמירת המשמרת',
      description:
        'השמירה שומרת את המשמרת בהגדרות הצוות, והיא מיד מופיעה במסכי השיבוץ והלוחות.',
    },
  },
  {
    id: 'onboarding-config-created',
    element: '[data-tour="config-shift-card"]',
    before: { type: 'onboarding-save-shift' },
    popover: {
      title: 'המשמרת נוצרה',
      description:
        'המשמרת נשמרה בהצלחה ומופיעה ברשימת המשמרות של הצוות.',
    },
  },
  getOnboardingTransitionStep(
    'הבא: מסך השיבוצים',
    'נעבור למסך השיבוצים כדי לשבץ עובד למשמרת שיצרנו.',
  ),
];

export const getAssignOnboardingSteps = (): TourStep[] => [
  {
    id: 'onboarding-assign-intro',
    element: '[data-tour="assign-board"]',
    popover: {
      title: 'מסך השיבוצים',
      description:
        'כאן משבצים עובדים למשמרות. המשמרת שיצרנו מופיעה עכשיו בלוח.',
    },
  },
  {
    id: 'onboarding-assign-card',
    element: '[data-tour-target-slot="true"]',
    before: { type: 'onboarding-mark-slot' },
    popover: {
      title: 'המשמרת החדשה',
      description: 'זו המשמרת שיצרנו בהגדרות, ביום שנבחר.',
    },
  },
  {
    id: 'onboarding-assign-users',
    element: '[data-tour="active-users"]',
    popover: {
      title: 'מי זמין לשיבוץ',
      description:
        'חברי הצוות והonCall מרוכזים כאן. נשבץ עובד אחד למשמרת החדשה.',
    },
  },
  {
    id: 'onboarding-assign-done',
    element: '[data-tour-target-slot="true"]',
    before: [
      { type: 'onboarding-mark-slot' },
      { type: 'onboarding-assign-user' },
    ],
    popover: {
      title: 'השיבוץ בוצע',
      description: 'העובד שובץ למשמרת ומופיע בכרטיס שלה.',
    },
  },
  getOnboardingTransitionStep(
    'הבא: טבלת האקסל',
    'נעבור לטבלת האקסל כדי לראות את השיבוץ בטבלה.',
  ),
];

export const getExcelTransitionOnboardingStep = (): TourStep =>
  getOnboardingTransitionStep(
    'הבא: עמוד הבית',
    'נחזור לעמוד הבית כדי לראות את המשמרת והשיבוץ בלוח.',
  );
