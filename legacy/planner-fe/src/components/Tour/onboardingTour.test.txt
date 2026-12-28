import {
  ONBOARDING_PHASE_PATHS,
  getAssignOnboardingSteps,
  getConfigOnboardingSteps,
  getNextOnboardingPhase,
  getOnboardingRecord,
  getOnboardingShiftDefaults,
  markOnboardingDone,
  pickEligibleOnboardingUser,
  saveOnboardingRecord,
  startOnboarding,
  updateOnboardingRecord,
  weekdayKey,
} from './onboardingTour';

const makeUser = (overrides: Record<string, any> = {}) =>
  ({
    _id: 'u1',
    name: 'User',
    active: true,
    role: 'readonly',
    isonCall: false,
    activeDates: [],
    archive: [],
    ...overrides,
  }) as any;

describe('onboardingTour helpers', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('builds shift defaults for the anchor weekday', () => {
    const tuesday = new Date(2026, 0, 6);
    expect(weekdayKey(tuesday)).toBe('tuesday');
    const defaults = getOnboardingShiftDefaults(tuesday);
    expect(defaults).toMatchObject({
      title: 'משמרת ראשונה',
      startTime: '08:00',
      endTime: '16:00',
      daysOfWeek: ['tuesday'],
      staffing: 1,
      nonRecurring: false,
    });
  });

  it('persists records per user and team and marks them done', () => {
    const record = startOnboarding('lead', 'team-a', {
      day: 'monday',
    });
    expect(record.status).toBe('active');
    expect(record.phase).toBe('config');
    expect(getOnboardingRecord('lead', 'team-a')?.shiftDay).toBe('monday');
    expect(getOnboardingRecord('lead', 'team-b')).toBeNull();
    expect(getOnboardingRecord('other', 'team-a')).toBeNull();

    updateOnboardingRecord('lead', 'team-a', {
      phase: 'assign',
      shiftId: 's1',
    });
    expect(getOnboardingRecord('lead', 'team-a')).toMatchObject({
      phase: 'assign',
      shiftId: 's1',
    });

    markOnboardingDone('lead', 'team-a');
    expect(getOnboardingRecord('lead', 'team-a')?.status).toBe('done');
  });

  it('falls back to memory when localStorage writes fail', () => {
    const setItem = jest
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new Error('quota');
      });
    const record = startOnboarding('mem-user', 'mem-team');
    expect(getOnboardingRecord('mem-user', 'mem-team')).toEqual(record);
    setItem.mockRestore();
  });

  it('walks the phase order and paths', () => {
    expect(getNextOnboardingPhase('config')).toBe('assign');
    expect(getNextOnboardingPhase('assign')).toBe('excel');
    expect(getNextOnboardingPhase('excel')).toBe('home');
    expect(getNextOnboardingPhase('home')).toBeNull();
    expect(ONBOARDING_PHASE_PATHS).toEqual({
      config: '/protected/config',
      assign: '/protected/shifts',
      excel: '/protected/excel',
      home: '/',
    });
  });
});

describe('pickEligibleOnboardingUser', () => {
  const date = new Date(2026, 0, 6);

  it('prefers active non-onCall readonly users', () => {
    const users = [
      makeUser({ _id: 'lead', role: 'teamLead' }),
      makeUser({ _id: 'worker', role: 'readonly' }),
      makeUser({
        _id: 'onCall',
        role: 'readonly',
        isonCall: true,
        activeDates: [{ team: 't', date: [date] }],
      }),
    ];
    expect(pickEligibleOnboardingUser(users, 't', date)?._id).toBe('worker');
  });

  it('skips inactive, archived, non-worker and inactive onCall users', () => {
    const users = [
      makeUser({ _id: 'inactive', active: false }),
      makeUser({
        _id: 'archived',
        archive: [{ team: 't', state: true }],
      }),
      makeUser({ _id: 'admin', role: 'admin' }),
      makeUser({
        _id: 'onCall-off',
        isonCall: true,
        activeDates: [{ team: 't', date: [new Date(2026, 0, 20)] }],
      }),
    ];
    expect(pickEligibleOnboardingUser(users, 't', date)).toBeNull();
  });

  it('accepts a onCall user whose activeDates cover the target date', () => {
    const users = [
      makeUser({
        _id: 'onCall-on',
        isonCall: true,
        activeDates: [{ team: 't', date: [date] }],
      }),
    ];
    expect(pickEligibleOnboardingUser(users, 't', date)?._id).toBe('onCall-on');
  });
});

describe('onboarding tour steps', () => {
  it('creates shift during the config phase', () => {
    const steps = getConfigOnboardingSteps();
    const actionTypes = steps.flatMap((step) => {
      const before = Array.isArray(step.before)
        ? step.before
        : step.before
          ? [step.before]
          : [];
      return before.map((action) => action.type);
    });
    expect(actionTypes).toContain('onboarding-prefill-shift');
    expect(actionTypes).toContain('onboarding-save-shift');
    expect(steps.every((step) => !!step.id)).toBe(true);
  });

  it('assigns a user to the targeted slot in the assign phase', () => {
    const steps = getAssignOnboardingSteps();
    const assignStep = steps.find((step) =>
      Array.isArray(step.before)
        ? step.before.some((a) => a.type === 'onboarding-assign-user')
        : step.before?.type === 'onboarding-assign-user',
    );
    expect(assignStep?.element).toBe('[data-tour-target-slot="true"]');
  });
});

describe('saveOnboardingRecord', () => {
  it('writes a record that getOnboardingRecord reads back', () => {
    saveOnboardingRecord('u', 't', {
      status: 'active',
      phase: 'excel',
      shiftId: 's1',
    });
    expect(getOnboardingRecord('u', 't')).toEqual({
      status: 'active',
      phase: 'excel',
      shiftId: 's1',
    });
  });
});
