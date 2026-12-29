import { makeAutoObservable } from 'mobx';

class CalendarUIStore {
  openModal = false;
  seledDateNote: Date | null = null;

  // Tour-driven requests. Components observe the token and read the payload
  // when it changes; `null` payload means "close".
  tourShiftSlotId: string | null = null;
  tourShiftToken = 0;
  tourAllTasksDate: Date | null = null;
  tourAllTasksToken = 0;
  // Tour highlight targets (which trigger element the tour currently points at).
  tourHighlightSlotId: string | null = null;
  tourHighlightNoteDate: Date | null = null;
  // Onboarding tour: the board card (created shift + date) the tour points at.
  onboardingTargetSlot: { shiftId: string; date: number } | null = null;
  // Tour-driven task creation flow (teamLead only).
  tourExpandUserToken = 0;
  tourAddTaskToken = 0;
  tourAddTaskOpen = false;

  constructor() {
    makeAutoObservable(this);
  }

  setOpenModal(val: boolean) {
    this.openModal = val;
  }

  setSelectedDateNote(date: Date) {
    this.seledDateNote = date;
  }

  /** Ask MyCalendar to open (slotId) or close (null) a shift detail card. */
  requestTourShift(slotId: string | null) {
    this.tourShiftSlotId = slotId;
    this.tourShiftToken++;
  }

  /** Ask the matching TaskModalTrigger to open (date) or close (null) AllTasksModal. */
  requestTourAllTasks(date: Date | null) {
    this.tourAllTasksDate = date;
    this.tourAllTasksToken++;
  }

  /** Mark the shift event the tour should point at (or clear with null). */
  setTourHighlightShift(slotId: string | null) {
    this.tourHighlightSlotId = slotId;
  }

  /** Mark the day-header "all tasks" button the tour should point at. */
  highlightTourAllTasks(date: Date | null) {
    this.tourAllTasksDate = date;
  }

  /** Mark the chat icon the tour should point at (or clear with null). */
  setTourHighlightNote(date: Date | null) {
    this.tourHighlightNoteDate = date;
  }

  /** Mark the board card the onboarding tour should point at (or clear). */
  setOnboardingTargetSlot(
    target: { shiftId: string; date: number } | null,
  ) {
    this.onboardingTargetSlot = target;
  }

  /** Expand the first participant in the open shift card. */
  requestTourExpandUser() {
    this.tourExpandUserToken++;
  }

  /** Open/close the "add task" input inside the expanded participant. */
  requestTourAddTask(open: boolean) {
    this.tourAddTaskOpen = open;
    this.tourAddTaskToken++;
  }

  /** Clear the task-flow tokens so they don't fire outside the tour. */
  resetTourTaskState() {
    this.tourExpandUserToken = 0;
    this.tourAddTaskToken = 0;
    this.tourAddTaskOpen = false;
  }
}

export const calendarUIStore = new CalendarUIStore();
