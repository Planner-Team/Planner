import { format } from 'date-fns';
import { getSlotTaskById } from '../services/apiService';
import { populatedSlotToDtoSlot, AppState } from '../state/appState';
import { PopulateSlot } from './types';

/**
 * Assign a single user to a board slot. Mirrors the drag-and-drop logic in
 * ShiftBoard.assignUserToSlot, but awaitable and with errors propagated so the
 * onboarding tour can verify the assignment before moving on.
 *
 * Returns false when the user is already assigned to the slot.
 */
export const assignUserToSlot = async (
  appState: AppState,
  target: PopulateSlot,
  user: any,
): Promise<boolean> => {
  if (target.users.some((u: any) => u._id === user._id)) return false;

  if (target._id) {
    try {
      const response = await getSlotTaskById(target._id, appState.socketId);
      if (response?.length > 0) {
        const slotTask = response[0];
        await appState.updateSlotTasks(slotTask._id, {
          ...slotTask,
          taskByUser: [
            ...(slotTask?.taskByUser ?? []),
            {
              user,
              tasks: [{ task: '', completed: false }],
            },
          ],
        });
      }
    } catch (err) {
      console.error('assignUserToSlot: failed to update slot tasks', err);
    }

    await appState.updateSlot(
      {
        ...target,
        users: [...target.users, user],
      },
      target._id.toString(),
    );
  } else {
    const globalTasks = target.shift.dailyTasks
      ? target.shift.dailyTasks
          .filter(
            (dailyTask) =>
              dailyTask.day ===
              format(new Date(target.date), 'EEEE').toLowerCase(),
          )
          .map((dailyTask) =>
            dailyTask.tasks.map((task) => ({
              task,
              completed: false,
            })),
          )
          .flat()
      : [];
    await appState.createSlot({
      ...populatedSlotToDtoSlot(target),
      users: [...target.users.map((u) => u._id), user._id],
      teamLeadNote: '',
      globalTasks: globalTasks,
    });
  }
  return true;
};
