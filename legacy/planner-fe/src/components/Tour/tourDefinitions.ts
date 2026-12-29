import { DriveStep } from 'driver.js';

/**
 * Guided-tour definitions.
 *
 * Targets use `data-tour` attributes (and a few CSS-module substring
 * selectors for legacy widget roots) so drivers survive class hashing.
 * Copy is Hebrew / RTL - keep step element + popover text in sync with
 * the actual UI.
 *
 * Per-step visibility - a step is shown only when ALL hold:
 *   - `roles` is absent, or the user's role is listed in it
 *   - `visibleOnPaths` is absent, or the current route matches one of them
 *   - `minTeams` is absent, or the user belongs to at least that many teams
 * Only add these gates when the target genuinely exists for that role/route;
 * an un-gated step whose element is missing renders as a floating centered
 * popover.
 *
 * Popover placement - anchored steps set `popover.side` / `popover.align`
 * explicitly. driver.js treats both as physical directions (not RTL-aware),
 * so the config tour (an RTL page) uses `bottom + end` for the top-right
 * tabs, `bottom + start` for the top-left team selector, `left` for cards
 * that sit on the right, and `right` for the bottom-left floating buttons.
 */
/**
 * Declarative "actions" the tour performs right before a step is shown -
 * e.g. flip the home page into the display mode the step explains, so the
 * popover points at the real UI. Resolved against appState in AppTour.
 */
export type TourStepAction =
  | { type: 'display-config'; value: 'calendar' | 'horizon' | 'byUser' }
  | { type: 'display-type'; value: 'day' | 'week' | 'month' }
  | { type: 'close-overlays' }
  | { type: 'highlight-shift' }
  | { type: 'open-shift' }
  | { type: 'expand-user' }
  | { type: 'add-task'; open: boolean }
  | { type: 'highlight-all-tasks' }
  | { type: 'open-all-tasks' }
  | { type: 'highlight-notification' }
  | { type: 'open-notification' }
  | { type: 'config-add-shift'; value: boolean; animate?: boolean }
  | { type: 'onboarding-prefill-shift' }
  | { type: 'onboarding-save-shift' }
  | { type: 'onboarding-mark-slot' }
  | { type: 'onboarding-assign-user' }

  | {
      type: 'click';
      selector: string;
      resumeStepId?: string;
      skipIfPaths?: string[];
    }

  | { type: 'scroll-to'; selector: string };

export type TourStep = DriveStep & {
  id?: string;
  roles?: string[];
  visibleOnPaths?: string[];
  /** Shown only when the user belongs to at least this many teams. */
  minTeams?: number;
  /** Run(s) before the step is highlighted (in both directions). */
  before?: TourStepAction | TourStepAction[];
  /** Per-role copy overrides, e.g. readonly sees chore-only wording. */
  rolePopovers?: Record<
    string,
    Partial<NonNullable<DriveStep['popover']>>
  >;
};


export type TourAvailability = {
  hasShift: boolean;
  hasShiftWithUsers: boolean;
  /** Assign users view: at least one visible user cell has an existing assignment. */
  hasUsersCellSlot?: boolean;
  /** Assign board: at least one card of the current board type is rendered. */
  hasAssignSlot?: boolean;
  /** Assign board: at least one of those cards has a user assigned. */
  hasAssignUser?: boolean;
};

export type TourDef = {
  id: string;
  title?: string;
  /** Sentence shown in the completion modal for this tour. */
  completionText?: string;
  paths: string[];
  roles?: string[];
  autoStartRoles?: string[];
  steps: TourStep[];
};

/**
 * Dynamic targets for the config tour. `data-tour` selectors point at every
 * card, so `querySelector` resolves the first one - the card the tour is
 * currently talking about. Each resolver accepts fallbacks (e.g. the card
 * footer, then the whole card, then the cards container) so a step never
 * loses its anchor when an optional control is not rendered.
 */
const configTarget =
  (...selectors: string[]) =>
  (): Element =>
    selectors.reduce<Element | null>(
      (found, selector) => found ?? document.querySelector(selector),
      null,
    ) ??
    document.querySelector('[data-tour="config-cards-area"]') ??
    document.body;

const CONFIG_ACTIONS = '.planner-config-actions';
const CONFIG_ARCHIVE_BTN = '[data-tour="config-archive-btn"]';
const CONFIG_CARD = '[data-tour="config-shift-card"]';
const CONFIG_FOOTER = '[data-tour="config-card-footer"]';
const CONFIG_STATIC_TASKS = '[data-tour="config-card-static-tasks"]';
const CONFIG_SCALE = '[data-tour="config-card-scale"]';
const CONFIG_EDIT = '[data-tour="config-card-edit"]';

// /protected/config route guard (roles with config access).
const CONFIG_ROLES = [
  'admin',
  'departmentLead',
  'departmentHead',
  'teamLead',
  'readonlyLead',
];
const ALL_ROLES = [
  'admin',
  'departmentLead',
  'departmentHead',
  'teamLead',
  'readonlyLead',
  'taskAssigner',
  'readonly',
];


const ASSIGN_BOARD_PATHS = [
  '/protected/shifts',
  '/taskAssigner/chores',
  '/protected/absence',
];
const ASSIGN_USERS_PATHS = [
  '/protected/shibutzByUsers',
  '/taskAssigner/shibutzByUsers',
];
const ASSIGN_PATHS = [...ASSIGN_BOARD_PATHS, ...ASSIGN_USERS_PATHS];

export const TOURS: TourDef[] = [
  {
    id: 'mainpage',
    title: 'עמוד הבית',
    completionText:
      'מעולה — עכשיו אתם מכירים את עמוד הבית: התצוגות, המשמרות, המשימות וההודעות.',
    paths: ['/', '/protected/mainpage'],
    roles: ['readonly', 'teamLead'],
    autoStartRoles: ['readonly', 'teamLead'],
    steps: [
      {
        element: '[data-tour="date-picker"]',
        popover: {
          title: 'התאריך',
          description: 'התאריך הנבחר קובע את מה שמוצג בלוח.',
        },
      },
      {
        element: '[data-tour="shifts-selection"]',
        roles: ['readonly'],
        popover: {
          side: 'right',
          align: 'center',
          title: 'סינון הפריטים בלוח',
          description:
            'כאן מסננים אילו משמרות, מטלות וחופשים יוצגו בלוח.\n' +
            'אפשר לבחור קטגוריה שלמה או פריטים מסוימים מתוכה.',
        },
      },
      {
        element: '[data-tour="user-stat-open-tasks"]',
        roles: ['readonly'],
        popover: {
          side: 'right',
          align: 'center',
          title: 'משימות פתוחות',
          description:
            'המספר מראה כמה משימות שלכם עדיין לא הושלמו.\n' +
            'לחיצה פותחת רשימה של המשימות עם התאריך של כל משימה; לחיצה על משימה פותחת את כרטיס המשמרת שלה, ושם אפשר לסמן אותה כבוצעה.',
        },
      },
      {
        element: '[data-tour="user-stat-next-shift"]',
        roles: ['readonly'],
        popover: {
          side: 'right',
          align: 'center',
          title: 'המשמרת הבאה',
          description:
            'מציגה את המשמרת הקרובה שלכם.\n' +
            'לחיצה פותחת את כרטיס המשמרת עם המשימות והמשתתפים.',
        },
      },
      {
        element: '[data-tour="user-stat-pending"]',
        roles: ['readonly'],
        popover: {
          side: 'right',
          align: 'center',
          title: 'בקשות ממתינות',
          description:
            'המספר מראה כמה מבקשות החופשה שלכם ממתינות לאישור.\n' +
            'לחיצה פותחת את רשימת הבקשות ופרטיהן.',
        },
      },
      {
        element: '[data-tour="user-stat-next-vacation"]',
        roles: ['readonly'],
        popover: {
          side: 'right',
          align: 'center',
          title: 'החופשה הבאה',
          description:
            'מציגה את החופשה הקרובה שלכם.\n' +
            'לחיצה פותחת את סוג החופשה, התאריך והזמן שנותר.',
        },
      },
      {
        element: '[data-tour="vacation-button"]',
        roles: ['readonly'],
        popover: {
          side: 'right',
          align: 'center',
          title: 'ניהול חופשות',
          description:
            'הכפתור פותח את ניהול החופשות: הגשת בקשת חופשה ומעקב אחר בקשות קיימות.',
        },
      },
      {
        element: '[data-tour="my-shifts-filter"]',
        roles: ['readonly'],
        popover: {
          side: 'bottom',
          align: 'end',
          title: 'רק המשמרות שלי',
          description:
            'לחיצה מסננת את הלוח ומציגה רק את המשמרות שאתם משובצים בהן.\n' +
            'לחיצה נוספת מבטלת את הסינון ומחזירה את כל המשמרות של הצוות.',
        },
      },
      {
        element: '[data-tour="home-view-toggle"]',
        before: [
          { type: 'close-overlays' },
          { type: 'display-config', value: 'calendar' },
        ],
        popover: {
          title: 'מצבי תצוגה',
          description: 'קלנדר, לפי יום או לפי עובד.',
        },
      },
      {
        element: '[data-tour="home-range-toggle"]',
        before: [
          { type: 'close-overlays' },
          { type: 'display-config', value: 'calendar' },
        ],
        popover: {
          title: 'טווח התצוגה',
          description: 'יום, שבוע או חודש — במצב קלנדר.',
        },
      },
      {
        element: '[data-tour="main-content"]',
        before: [
          { type: 'close-overlays' },
          { type: 'display-config', value: 'calendar' },
          { type: 'display-type', value: 'week' },
        ],
        popover: {
          title: 'לוח התכנון',
          description: 'השבוע של הצוות.',
        },
      },
      {
        id: 'shift-event',
        element: '[data-tour="tour-shift-event"]',
        before: [
          { type: 'close-overlays' },
          { type: 'display-config', value: 'calendar' },
          { type: 'display-type', value: 'week' },
          { type: 'highlight-shift' },
        ],
        popover: {
          title: 'פתיחת משמרת',
          description: 'לחיצה על משמרת פותחת את הכרטיס שלה.',
        },
      },
      {
        id: 'task-modal',
        element: '[data-tour="task-modal"]',
        before: [
          { type: 'display-config', value: 'calendar' },
          { type: 'display-type', value: 'week' },
          { type: 'open-shift' },
        ],
        popover: {
          title: 'משימות המשמרת',
          description: 'משימות כלליות ואישיות של המשתתפים.',
        },
      },
      {
        id: 'user-row',
        element: '[data-tour="tour-user-row"]',
        roles: ['teamLead'],
        before: [{ type: 'expand-user' }],
        popover: {
          title: 'משימות המשתתף',
          description: 'לחיצה על משתתף פותחת את המשימות שלו.',
        },
      },
      {
        id: 'add-task',
        element: '[data-tour="tour-add-task"]',
        roles: ['teamLead'],
        before: [
          { type: 'expand-user' },
          { type: 'add-task', open: false },
        ],
        popover: {
          title: 'הוספת משימה',
          description: 'לחיצה על "הוסף משימה למשתמש" פותחת שדה למשימה חדשה.',
        },
      },
      {
        id: 'new-task-input',
        element: '[data-tour="tour-new-task-input"]',
        roles: ['teamLead'],
        before: [
          { type: 'display-config', value: 'calendar' },
          { type: 'display-type', value: 'week' },
          { type: 'open-shift' },
          { type: 'expand-user' },
          { type: 'add-task', open: true },
        ],
        popover: {
          title: 'כתיבת המשימה',
          description: 'כותבים את המשימה ולוחצים Enter — היא נשמרת מיד.',
        },
      },
      {
        element: '[data-tour="all-tasks-trigger"]',
        before: [
          { type: 'close-overlays' },
          { type: 'display-config', value: 'calendar' },
          { type: 'display-type', value: 'week' },
          { type: 'highlight-all-tasks' },
        ],
        popover: {
          title: 'כל המשימות',
          description: 'הכפתור בראש היום פותח את כל משימות היום.',
        },
      },
      {
        element: '.planner-tour-all-tasks-modal .ant-modal-content',
        before: [
          { type: 'display-config', value: 'calendar' },
          { type: 'display-type', value: 'week' },
          { type: 'open-all-tasks' },
        ],
        popover: {
          title: 'כל המשימות של היום',
          description: 'כל המשימות של היום במקום אחד.',
        },
      },
      {
        element: '[data-tour="day-view"]',
        before: [
          { type: 'close-overlays' },
          { type: 'display-type', value: 'day' },
        ],
        popover: {
          title: 'תצוגת יום',
          description: 'משמרות היום, הודעות ומשימות בצד.',
        },
      },
      {
        element: '[data-tour="month-view"]',
        before: [
          { type: 'close-overlays' },
          { type: 'display-type', value: 'month' },
        ],
        popover: {
          title: 'תצוגת חודש',
          description: 'כרטיס לכל יום בחודש.',
        },
      },
      {
        element: '[data-tour="notification-trigger"]',
        before: [
          { type: 'close-overlays' },
          { type: 'display-type', value: 'month' },
          { type: 'highlight-notification' },
        ],
        popover: {
          title: 'הודעות היום',
          description: 'סמל ההודעות בראש היום פותח את הודעות התיאום של היום.',
        },
      },
      {
        element: '.planner-tour-notification-modal .ant-modal-content',
        before: [{ type: 'open-notification' }],
        popover: {
          title: 'הודעות ותיאום יום',
          description: 'צפייה בהודעות. רש"ץ יכול להוסיף ולערוך.',
        },
      },
    ],
  },
  {
    id: 'assign',
    title: 'מסך השיבוצים',
    completionText:
      'מעולה — עכשיו אתם מכירים את מסך השיבוצים: הלוח, תצוגת העובדים והשיבוץ.',
    paths: ASSIGN_PATHS,
    autoStartRoles: ALL_ROLES,
    steps: [
      {
        popover: {
          title: 'מסך השיבוצים',
          description:
            'כאן משבצים עובדים למשמרות. כל שינוי נשמר אוטומטית, בלי כפתור שמירה.',
        },
        rolePopovers: {
          readonly: {
            description:
              'כאן משבצים עובדים למטלות. כל שינוי נשמר אוטומטית, בלי כפתור שמירה.',
          },
        },
      },
      {
        element: '[data-tour="assign-view-toggle"]',
        popover: {
          title: 'שתי דרכים להסתכל',
          description:
            'אפשר לעבוד לפי משמרות בלוח, או לפי עובדים בטבלה. זה אותו מידע, רק מסודר אחרת.',
        },
        rolePopovers: {
          readonly: {
            description:
              'אפשר לעבוד לפי מטלות בלוח, או לפי עובדים בטבלה. זה אותו מידע, רק מסודר אחרת.',
          },
        },
      },
      {
        id: 'type-buttons',
        // Readonly users only have chores available, so the type switcher is
        // not part of their workflow.
        roles: ALL_ROLES.filter((r) => r !== 'readonly'),
        element: '[data-tour="assign-type-buttons"]',
        before: [
          {

            type: 'click',
            selector: '[data-tour="assign-view-shifts"]',
            resumeStepId: 'type-buttons',
            skipIfPaths: ASSIGN_BOARD_PATHS,
          },
        ],
        popover: {
          title: 'משמרות, מטלות וחופשים',
          description:
            'הכפתורים האלה מחליפים את סוג המידע בלוח.',
        },
      },
      {
        id: 'shifts-storage',
        element: '[data-tour="shifts-storage"]',
        before: [
          {
            type: 'click',
            selector: '[data-tour="assign-view-shifts"]',
            resumeStepId: 'shifts-storage',
            skipIfPaths: ASSIGN_BOARD_PATHS,
          },
        ],
        popover: {
          title: 'מה אפשר לשבץ',
          description:
            "כאן נמצאות המשמרות, מטלות וחופשים אשר ניתנות לגרירה ללוח.",
        },
        rolePopovers: {
          readonly: {
            description:
              'כאן נמצאות המטלות שאפשר לגרור אל הלוח.',
          },
        },
      },
      {
        element: '[data-tour="active-users"]',
        popover: {
          title: 'מי זמין לשיבוץ',
          description:
            'חברי הצוות והonCall מרוכזים כאן, ואפשר לגרור כל אחד מהם ישר אל המשמרת.',
        },
        rolePopovers: {
          readonly: {
            description:
              'חברי הצוות והonCall מרוכזים כאן, ואפשר לגרור כל אחד מהם ישר אל המטלה.',
          },
        },
      },
      {
        element: '[data-tour="assign-board"]',
        popover: {
          title: 'הלוח',
          description: 'הלוח מחולק לימים, ובכל יום מוצגות המשמרות שלו.',
        },
        rolePopovers: {
          readonly: {
            description:
              'הלוח מחולק לימים, ובכל יום מוצגות המטלות שלו.',
          },
        },
      },
      {
        element: '[data-tour="assign-day-header"]',
        popover: {
          title: 'בחירת ימים',
          description:
            'לחיצה ימנית על כותרת היום מסמנת אותו. אפשר לבחור כמה ימים יחד, ואז לשבץ לכולם בבת אחת.',
        },
      },
      {
        id: 'assign-slot-header',
        element: '[data-tour="assign-slot-header"]',
        // The board scrolls horizontally; scroll synchronously before driver
        // measures the element so the popover lands next to it.
        before: [{ type: 'scroll-to', selector: '[data-tour="assign-slot-header"]' }],
        popover: {
          title: 'בחירת משמרות',
          description:
            'לחיצה על כותרת המשמרת בוחרת אותה (מסגרת טורקיז). אפשר לבחור כמה משמרות; גרירת עובד לאחת מהן משבצת אותו בכולן.',
        },
        rolePopovers: {
          readonly: {
            title: 'בחירת מטלות',
            description:
              'לחיצה על כותרת המטלה בוחרת אותה (מסגרת טורקיז). אפשר לבחור כמה מטלות; גרירת עובד לאחת מהן משבצת אותו בכולן.',
          },
        },
      },
      {
        element: '[data-tour="assign-slider"]',
        popover: {
          title: 'גלילת הלוח',
          description: 'אפשר להזיז את הלוח עם המחוון.',
        },
      },
      {
        id: 'assign-slot-card',
        element: '[data-tour="assign-slot"]',
        before: [{ type: 'scroll-to', selector: '[data-tour="assign-slot"]' }],
        popover: {
          title: 'משבצת',
          description:
            'הכוכב מסמן משמרת , והמספר מראה כמה עובדים משובצים מתוך כמה נדרשים.',
        },
        rolePopovers: {
          readonly: {
            description:
              'כרטיס המטלה מציג את שם המטלה ואת המשתתפים המשובצים בה.',
          },
        },
      },
      {
        id: 'assign-user-card',
        element: '[data-tour="user-card"]',
        before: [{ type: 'scroll-to', selector: '[data-tour="user-card"]' }],
        popover: {
          title:"הסרת עובד",
          description:
            'כשמעבירים את העכבר על עובד משובץ מופיע ✕, ולחיצה עליו מסירה אותו מהמשמרת.',
        },
        rolePopovers: {
          readonly: {
            description:
              'כשמעבירים את העכבר על עובד משובץ מופיע ✕, ולחיצה עליו מסירה אותו מהמטלה.',
          },
        },
      },
      {
        id: 'assign-slot-remove',
        element: '[data-tour="assign-slot"]',
        before: [{ type: 'scroll-to', selector: '[data-tour="assign-slot"]' }],
        popover: {
          title: "הסרת משמרת",
          description:
            'באותה דרך מסירים משמרת אופציונלית, מטלה או חופשה.',
        },
        rolePopovers: {
          readonly: {
            title: 'הסרת מטלה',
            description:
              'באותה דרך מסירים מטלה מהלוח.',
          },
        },
      },
      {
        element: '[data-tour="assign-view-users"]',
        before: [
          {
            type: 'click',
            selector: '[data-tour="assign-view-users"]',
            resumeStepId: 'users-table',
          },
        ],
        popover: {
          title: 'מעבר לתצוגת עובדים',
          description: 'לחיצה כאן מחליפה את הלוח בטבלה שמסודרת לפי עובדים.',
        },
      },
      {
        id: 'users-table',
        element: '[data-tour="users-table"]',
        popover: {
          title: 'הטבלה',
          description: 'כל שורה היא עובד וכל עמודה היא יום, ואפשר לשבץ ישר בתוך התא.',
        },
        rolePopovers: {
          readonly: {
            description:
              'כל שורה היא עובד וכל עמודה היא יום, ואפשר לשבץ מטלה ישר בתוך התא.',
          },
        },
      },
      {
        element: '[data-tour="users-cell-input"]',
        before: [
          { type: 'scroll-to', selector: '[data-tour="users-cell-input"]' },
        ],
        popover: {
          title: 'שיבוץ בתא',
          description:
            'מקלידים שם של משמרת ובוחרים מההצעות, והשיבוץ נשמר מיד.',
        },
        rolePopovers: {
          readonly: {
            description:
              'מקלידים שם של מטלה ובוחרים מההצעות, והשיבוץ נשמר מיד.',
          },
        },
      },
      {
        id: 'users-cell-slot',
        element: '[data-tour="users-cell-slot"]',
        before: [
          { type: 'scroll-to', selector: '[data-tour="users-cell-slot"]' },
        ],
        popover: {
          title: 'שיבוץ קיים',
          description:
            'תא צבעוני הוא שיבוץ שכבר קיים, וה־✕ מסיר את המשמרת של העובד באותו יום.',
        },
        rolePopovers: {
          readonly: {
            description:
              'תא צבעוני הוא שיבוץ שכבר קיים, וה־✕ מסיר את המטלה של העובד באותו יום.',
          },
        },
      },
      {
        element: '[data-tour="date-picker"]',
        before: [{ type: 'close-overlays' }],
        popover: {
          title: 'התאריך',
          description:
            "התאריך הנבחר קובע את מה שמוצג בלוח.",
        },
      },
      {
        element: '[data-tour="all-shifts-lists"]',
        popover: {
          title: 'רשימות הצוות',
          description:
            'במצב לפי עובדים, סרגל הצד מציג את המשמרות, המטלות והחופשים של הצוות, כל אחד ברשימה משלו.',
        },
        rolePopovers: {
          readonly: {
            description:
              'במצב לפי עובדים, סרגל הצד מציג את המטלות של הצוות.',
          },
        },
      },
      {
        before: [{ type: 'close-overlays' }],
        popover: {
          title: 'סיימנו 🎯',
          description: 'אפשר לחזור לסיור בכל רגע מכפתור המצפן בתפריט.',
        },
      },
    ],
  },
  {
    id: 'excel',
    title: 'טבלת אקסל',
    completionText:
      'מעולה — עכשיו אתם מכירים את טבלת האקסל: הייצוא, הגלילה והעריכה בתאים.',
    paths: ['/protected/excel'],
    roles: CONFIG_ROLES,
    autoStartRoles: CONFIG_ROLES,
    steps: [
      {
        element: '[data-tour="date-picker"]',
        popover: {
          title: 'התאריך',
          description: 'קובע את טווח התאריכים בעמודות.',
        },
      },
      {
        element: '[data-tour="excel-export"]',
        popover: {
          title: 'הורדה לאקסל',
          description: 'כפתור ההורדה הצף מוריד את הטבלה לקובץ אקסל.',
        },
      },
      {
        element: '[data-tour="excel-slider"]',
        popover: {
          title: 'גלילה אופקית',
          description: 'סרגל הגלילה מזיז את הטבלה הרחבה.',
        },
      },
      {
        element: '[data-tour="excel-table"]',
        popover: {
          title: 'טבלת השיבוצים',
          description:
            'עובדים לפי שורות ותאריכים לפי עמודות. לחיצה על תא פותחת בחירת משמרת, חצים מנווטים ו-Ctrl+C/V/X, Delete ו-Ctrl+Z/Y עורכים.',
        },
      },
    ],
  },
  {
    id: 'config',
    title: 'הגדרות הצוות',
    completionText:
      'מעולה — עכשיו אתם מכירים את הגדרות הצוות: המשמרות, המטלות והחופשים.',
    paths: ['/protected/config'],
    autoStartRoles: CONFIG_ROLES,
    steps: [
      {
        popover: {
          title: 'הגדרות הצוות',
          description:
            'כאן מגדירים את המשמרות, המטלות והחופשים של הצוות. ההגדרות משמשות את מסכי השיבוץ והלוחות.',
        },
      },
      {
        element: '[data-tour="select-team"]',
        minTeams: 2,
        popover: {
          side: 'bottom',
          align: 'start',
          title: 'הצוות הפעיל',
          description:
            'ההגדרות מוצגות עבור הצוות הנבחר. החלפת צוות מחליפה את הרשימות.',
        },
      },
      {
        element: '[data-tour="config-main-tabs"]',
        popover: {
          side: 'bottom',
          align: 'end',
          title: 'משמרות, מטלות, חופשים',
          description: 'שלוש לשוניות ראשיות - כל אחת מגדירה סוג פעילות אחר.',
        },
      },
      {
        element: '[data-tour="config-type-tabs"]',
        popover: {
          side: 'bottom',
          align: 'end',
          title: 'סוגי משמרות',
          description:
            'קבועות - משמרות שבועיות עם ימים קבועים; רק אותן אפשר לסדר בגרירה.\n' +
            'אופציונליות - ללא ימים קבועים.\n' +
            'מוגעלקולריות - משותפות לכמה צוותים.\n' +
            'המספר = כמות הפריטים הפעילים (ללא ארכיון).',
        },
      },
      {
        element: '[data-tour="config-new-btn"]',
        before: { type: 'config-add-shift', value: true, animate: true },
        popover: {
          side: 'right',
          align: 'center',
          title: 'הוספת פריט חדש',
          description:
            'הכפתור + פותח כרטיס חדש בתחתית הרשימה. ממלאים ושומרים.',
        },
      },
      {
        element: configTarget(
          '[data-tour="config-new-shift-form"] [data-tour="config-shift-edit-body"]',
          '[data-tour="config-shift-edit-body"]',
          '[data-tour="config-new-shift-form"]',
        ),
        before: { type: 'config-add-shift', value: true },
        popover: {
          side: 'left',
          align: 'center',
          title: 'שדות הכרטיס',
          description:
            'שם וצבע, שעות או "יום מלא", כוח אדם מינימלי, ימי השבוע (מחלקה), ' +
            'צוותים (מחלקה) והערות.\n' +
            'שמירה ב"שמור שינויים" + אישור; "בטל" סוגר בלי לשמור.',
        },
      },
      {
        element: configTarget(CONFIG_CARD),
        popover: {
          side: 'left',
          align: 'center',
          title: 'כרטיס המשמרת',
          description:
            'שם, שעות (או "יום מלא"), ימים, הערות, צוותים (מחלקה) וכוח אדם מינימלי (👥).\n' +
            'כוכב = משמרת .\n' +
            'בקבועות: המספר והגרירה קובעים את סדר העדיפות.',
        },
      },
      {
        element: configTarget('[data-tour="config-card-header"]', CONFIG_CARD),
        popover: {
          side: 'left',
          align: 'center',
          title: 'שינוי סדר בגרירה',
          description:
            'רק במשמרות הקבועות: <b>גרירה</b> של כרטיס לפי הידית או הכותרת משנה את הסדר.\n' +
            'המספר מציג את מקום המשמרת בסדר העדיפות.',
        },
      },
      {
        element: configTarget(CONFIG_FOOTER, CONFIG_CARD),
        popover: {
          side: 'left',
          align: 'center',
          title: 'פעולות על הפריט',
          description:
            'משימות קבועות - משימות יומיות למשמרות עם ימים.\n' +
            'סקלה - ניקוד 0–2 לחישוב עומס.\n' +
            'עיפרון - עריכה; ארכיון - העברה לארכיון.',
        },
      },
      {
        element: configTarget(CONFIG_ARCHIVE_BTN, CONFIG_ACTIONS),
        popover: {
          side: 'right',
          align: 'center',
          title: 'ארכיון',
          description:
            'פותח את הארכיון של הלשונית והסוג הנוכחיים; המספר על הכפתור = כמות פריטים בארכיון.\n' +
            '"הוצא מהארכיון" מחזיר לפעילים בסוף סדר העדיפות. העברה לארכיון אינה מוחקת.',
        },
      },
      {
        popover: {
          title: 'מוכנים להתחיל',
          description:
            'התחילו מ"משמרות ← קבועות". כל שינוי שנשמר מופיע במסכי השיבוץ.\n' +
            'לחזרה לסיור: "סיור מודרך" בתפריט.',
        },
      },
    ],
  },
];

// Mainpage steps that depend on the team having data. When the data is
// missing they're replaced by the fallback steps below, which still point at
// the place the item would appear.
const SHIFT_STEP_IDS = new Set([
  'shift-event',
  'task-modal',
  'user-row',
  'add-task',
  'new-task-input',
]);
const PARTITION_STEP_IDS = new Set(['user-row', 'add-task', 'new-task-input']);

const EMPTY_SHIFT_STEP: TourStep = {
  element: '[data-tour="main-content"]',
  before: [
    { type: 'close-overlays' },
    { type: 'display-config', value: 'calendar' },
    { type: 'display-type', value: 'week' },
  ],
  popover: {
    title: 'אין משמרות להצגה',
    description:
      'כשיהיו משמרות משובצות הן יופיעו בלוח השבוע. לחיצה על משמרת תפתח את הכרטיס שלה.',
  },
};

const EMPTY_PARTICIPANTS_STEP: TourStep = {
  element: '[data-tour="task-modal"]',
  before: [
    { type: 'display-config', value: 'calendar' },
    { type: 'display-type', value: 'week' },
    { type: 'open-shift' },
  ],
  popover: {
    title: 'משימות המשתתפים',
    description:
      'כשמשובצים משתתפים למשמרת, בכרטיס המשמרת מופיעות המשימות שלהם והאפשרות להוסיף חדשות.',
  },
};

// Assign board: when the visible board has no cards at all, explain where
// they will appear instead of pointing at missing slot/user elements.
const EMPTY_ASSIGN_BOARD_STEP: TourStep = {
  element: '[data-tour="assign-board"]',
  popover: {
    title: 'אין עדיין פריטים להצגה',
    description:
      'כשיהיו משמרות או מטלות בלוח, אפשר לפתוח כרטיס, לגרור אליו עובד ולבחור כמה פריטים יחד.',
  },
  rolePopovers: {
    readonly: {
      title: 'אין עדיין מטלות להצגה',
      description:
        'כשיהיו מטלות בלוח, אפשר לפתוח כרטיס, לגרור אליו עובד ולבחור כמה מטלות יחד.',
    },
  },
};

// Assign users view: when no visible cell has an existing assignment yet,
// point at a cell instead of a missing users-cell-slot element.
const EMPTY_ASSIGNED_SLOT_STEP: TourStep = {
  element: '[data-tour="users-cell"]',
  before: [{ type: 'scroll-to', selector: '[data-tour="users-cell"]' }],
  popover: {
    title: 'אין עדיין שיבוצים להצגה',
    description:
      'אחרי שמשבצים עובד, השיבוץ מופיע בתא שלו כאייקון צבעוני, וה־✕ מסיר אותו.',
  },
  rolePopovers: {
    readonly: {
      description:
        'אחרי שמשבצים עובד למטלה, השיבוץ מופיע בתא שלו כאייקון צבעוני, וה־✕ מסיר אותו.',
    },
  },
};

const stripTourFields = (step: TourStep): DriveStep => {
  // `id` is kept on the emitted DriveStep: it survives driver.js untouched and
  // lets a route switch resume the tour at the right step.
  const {
    roles: _roles,
    visibleOnPaths: _paths,
    minTeams: _minTeams,
    rolePopovers: _rolePopovers,
    ...rest
  } = step;
  return rest as DriveStep;
};

/**
 * Filter a tour's steps for the current role/route/team count, and for the
 * mainpage tour swap data-dependent steps for empty-state fallbacks when the
 * team has no shifts or no participants assigned.
 */
export const getTourSteps = (
  tour: TourDef,
  pathname: string,
  role: string | undefined,
  availability?: TourAvailability,
  teamCount = 0,
): DriveStep[] => {
  const eligible = tour.steps.filter((step: TourStep) => {
    if (step.roles && (role == null || !step.roles.includes(role))) return false;
    if (step.visibleOnPaths && !step.visibleOnPaths.includes(pathname)) {
      return false;
    }
    if (step.minTeams != null && teamCount < step.minTeams) return false;
    return true;
  });

  const withRolePopover = (step: TourStep): TourStep => {
    const override = role ? step.rolePopovers?.[role] : undefined;
    if (!override || !step.popover) return step;
    return { ...step, popover: { ...step.popover, ...override } };
  };

  const finish = (steps: TourStep[]): DriveStep[] =>
    steps.map((step) => stripTourFields(withRolePopover(step)));

  if (tour.id === 'assign') {
    const BOARD_CARD_STEP_IDS = new Set([
      'assign-slot-header',
      'assign-slot-card',
      'assign-user-card',
      'assign-slot-remove',
    ]);
    let assignSteps = eligible;
    if (availability) {
      const filtered: TourStep[] = [];
      let addedEmptyBoard = false;
      for (const step of assignSteps) {
        // No cards on this board -> swap the card-specific steps for one
        // empty-state explanation anchored to the board itself.
        if (
          availability.hasAssignSlot === false &&
          step.id &&
          BOARD_CARD_STEP_IDS.has(step.id)
        ) {
          if (!addedEmptyBoard) {
            addedEmptyBoard = true;
            filtered.push(EMPTY_ASSIGN_BOARD_STEP);
          }
          continue;
        }
        // Cards exist but no user assigned anywhere -> nothing to hover the ✕ on.
        if (
          availability.hasAssignSlot !== false &&
          availability.hasAssignUser === false &&
          step.id === 'assign-user-card'
        ) {
          continue;
        }
        filtered.push(step);
      }
      assignSteps = filtered;
      if (availability.hasUsersCellSlot === false) {
        assignSteps = assignSteps.map((step) =>
          step.id === 'users-cell-slot' ? EMPTY_ASSIGNED_SLOT_STEP : step,
        );
      }
    }
    return finish(assignSteps);
  }

  if (tour.id !== 'mainpage' || !availability) {
    return finish(eligible);
  }

  const { hasShift, hasShiftWithUsers } = availability;
  const result: TourStep[] = [];
  let addedEmptyShift = false;
  let addedEmptyParticipants = false;
  for (const step of eligible) {
    const id = step.id;
    if (!hasShift) {
      if (id && SHIFT_STEP_IDS.has(id)) {
        if (!addedEmptyShift) {
          addedEmptyShift = true;
          result.push(EMPTY_SHIFT_STEP);
        }
        continue;
      }
      result.push(step);
      continue;
    }
    if (id && PARTITION_STEP_IDS.has(id) && !hasShiftWithUsers) {
      if (!addedEmptyParticipants) {
        addedEmptyParticipants = true;
        result.push(EMPTY_PARTICIPANTS_STEP);
      }
      continue;
    }
    result.push(step);
  }
  return finish(result);
};

export const getTourForPath = (
  path: string,
  role?: string,
): TourDef | undefined =>
  TOURS.find(
    (t) =>
      t.paths.includes(path) &&
      (!t.roles || (role != null && t.roles.includes(role))),
  );

/** Fired by the sidebar "guided tour" button; AppTour listens. */
export const TOUR_EVENT = 'planner:start-tour';
export const startTour = () => window.dispatchEvent(new Event(TOUR_EVENT));

/**
 * Fired by AppTour right before it drives, so a page can reset local UI the
 * tour depends on (the config page resets to the "shifts → regular" tab so
 * every step has a deterministic target). Dispatch, wait a tick for React to
 * commit, then drive.
 */
export const TOUR_PREPARE_EVENT = 'planner:prepare-tour';
export const prepareTour = () => window.dispatchEvent(new Event(TOUR_PREPARE_EVENT));

/**
 * Fired by AppTour when a step opens/closes the "new shift" edit card, so the
 * config page can toggle `isAddingNew` (and pulse the + button when asked).
 */
export const TOUR_CONFIG_ADD_EVENT = 'planner:tour-config-add';
export const setTourConfigAddingNew = (adding: boolean, animate = false) =>
  window.dispatchEvent(
    new CustomEvent<{ adding: boolean; animate: boolean }>(
      TOUR_CONFIG_ADD_EVENT,
      { detail: { adding, animate: adding && animate } },
    ),
  );

// Tour-driven route switch. A "click" action presses a control that navigates
// to another tour page; the step to open once that page mounts is parked here.
let pendingTourResumeStepId: string | null = null;
export const scheduleTourResume = (stepId: string) => {
  pendingTourResumeStepId = stepId;
};
export const clearTourResume = () => {
  pendingTourResumeStepId = null;
};
export const consumeTourResume = (): string | null => {
  const id = pendingTourResumeStepId;
  pendingTourResumeStepId = null;
  return id;
};

// "קדימה" from the completion modal navigates to the next tour's page; the
// request is parked here and consumed by AppTour once that route is mounted.
let pendingTourStartPath: string | null = null;
export const scheduleTourStartOnPath = (path: string) => {
  pendingTourStartPath = path;
};
export const consumeScheduledTourStart = (path: string) => {
  if (pendingTourStartPath !== path) return false;
  pendingTourStartPath = null;
  return true;
};

export const getTourUserKey = (
  user?: { _id?: string; username?: string; workId?: string } | null,
): string => user?._id || user?.username || user?.workId || 'guest';

const tourDoneKey = (id: string, userKey: string) =>
  `planner-tour-done-${id}-${userKey}`;

export const isTourDone = (id: string, userKey: string) =>
  localStorage.getItem(tourDoneKey(id, userKey)) === '1';

export const markTourDone = (id: string, userKey: string) =>
  localStorage.setItem(tourDoneKey(id, userKey), '1');
