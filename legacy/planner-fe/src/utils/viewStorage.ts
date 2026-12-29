
const HOME_VIEW_KEY = 'planner-home-view';
const ASSIGN_VIEW_KEY = 'planner-assign-view';

export const HOME_VIEWS = ['calendar', 'horizon', 'byUser'] as const;
export type HomeView = (typeof HOME_VIEWS)[number];

export const DEFAULT_HOME_VIEW: HomeView = 'calendar';

export const ASSIGN_VIEWS = ['shift', 'users'] as const;
export type AssignView = (typeof ASSIGN_VIEWS)[number];

function read<T extends string>(key: string, allowed: readonly T[]): T | null {
  try {
    const value = localStorage.getItem(key);
    return value !== null && (allowed as readonly string[]).includes(value)
      ? (value as T)
      : null;
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore; the view simply falls back to its default next time.
  }
}

export function getHomeView(): HomeView | null {
  return read(HOME_VIEW_KEY, HOME_VIEWS);
}

export function setHomeView(view: string): void {
  if ((HOME_VIEWS as readonly string[]).includes(view)) {
    write(HOME_VIEW_KEY, view);
  }
}

export function getAssignView(): AssignView | null {
  return read(ASSIGN_VIEW_KEY, ASSIGN_VIEWS);
}

export function setAssignView(view: AssignView): void {
  write(ASSIGN_VIEW_KEY, view);
}
