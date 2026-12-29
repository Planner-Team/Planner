import {
  useCallback,
  useEffect,
  useRef,
  type Dispatch,
  type SetStateAction,
} from 'react';
import { SlotTask } from '../../../../utils/types';

export interface UserTask {
  user: any;
  tasks: Array<{ task: string; completed: boolean; _id?: string }>;
}

export interface GlobalTask {
  _id?: string;
  task: string;
  completed: boolean;
}

interface TaskApi {
  updateSlot: (slot: any, slotId: string) => Promise<void>;
  updateSlotTasks: (
    slotTaskId: string,
    data: { slotId: string; taskByUser: UserTask[] },
  ) => Promise<any | null>;
  createSlotTask: (
    slotId: string,
    users: any[],
    slotDate: Date,
  ) => Promise<any | null>;
  updateElectronSlot: (globalTaskId: string, completed: boolean) => Promise<any>;
}

interface UseTaskManagementProps {
  slotId: string;
  slotTaskId: string | null;
  slot: any;
  slotTask: any;
  api: TaskApi;
  setSlot: Dispatch<SetStateAction<any>>;
  setSlotTask: Dispatch<SetStateAction<any>>;
  isReadonly?: boolean;
}

export function useTaskManagement({
  slotId,
  slotTaskId,
  slot,
  slotTask,
  api,
  setSlot,
  setSlotTask,
  isReadonly = false,
}: UseTaskManagementProps) {
  const slotRef = useRef(slot);
  const slotTaskRef = useRef(slotTask);
  const slotTaskIdRef = useRef(slotTaskId);

  const getSlotTaskId = useCallback(() => slotTaskIdRef.current, []);
  const updateSlotTaskId = useCallback((id: string | null) => {
    slotTaskIdRef.current = id;
  }, []);

  const findUserIndex = (taskByUser: any[], userId: string) =>
    taskByUser.findIndex((entry: any) => {
      const entryUserId =
        entry?.user?._id?.toString() ?? entry?.user?.toString();
      return entryUserId === userId;
    });
  useEffect(() => {
    slotRef.current = slot;
  }, [slot]);

  useEffect(() => {
    slotTaskRef.current = slotTask;
  }, [slotTask]);

  useEffect(() => {
    slotTaskIdRef.current = slotTaskId;
  }, [slotTaskId]);

  // ========== GLOBAL TASK OPERATIONS ==========


  const toggleGlobalTask = useCallback(
     async (taskIndex: number, completed: boolean) => {
    const prevSlot = slotRef.current;
    const globalTasks = prevSlot.globalTasks ?? [];
    const task = globalTasks[taskIndex];

    // Optimistic update
    const updatedGlobalTasks = globalTasks.map((t: any, i: number) =>
      i === taskIndex ? { ...t, completed } : t,
    );
    const updatedSlot = { ...prevSlot, globalTasks: updatedGlobalTasks };
     setSlot(updatedSlot);
    slotRef.current = updatedSlot;

    try {
      if (isReadonly) {
        // Use the electron-style endpoint for readonly users
        if (!task?._id) {
          throw new Error('Global task has no _id');
        }
        await api.updateElectronSlot(task._id, completed);
      } else {
        await api.updateSlot(updatedSlot, slotId);
      }
    } catch (error) {
      console.log('toggleGlobalTask error', error);
      setSlot(prevSlot);
      slotRef.current = prevSlot;
      throw error;
    }
    },
    [slotId, api, setSlot],
  );

  
  

  // ========== USER TASK OPERATIONS ==========

  const toggleUserTask = useCallback(
    async (userId: string, taskIndex: number, completed: boolean) => {
      const id = slotTaskIdRef.current;
      if (!id) return;

      const prevSlotTask = slotTaskRef.current;
      const workSlotTask = prevSlotTask ?? { slotId, taskByUser: [] };
      const taskByUser = Array.isArray(workSlotTask.taskByUser)
        ? workSlotTask.taskByUser
        : [];

      const userIdx = findUserIndex(taskByUser, userId);
      if (userIdx === -1) return;

      const updatedTaskByUser = taskByUser.map((user: any, ui: number) =>
        ui === userIdx
          ? {
              ...user,
              tasks: user.tasks.map((t: any, ti: number) =>
                ti === taskIndex ? { ...t, completed } : t,
              ),
            }
          : user,
      );

      const updatedSlotTask = {
        ...workSlotTask,
        taskByUser: updatedTaskByUser,
      };

      setSlotTask(updatedSlotTask);
      slotTaskRef.current = updatedSlotTask;

      try {
        const serverSlotTask = await api.updateSlotTasks(id, {
          slotId,
          taskByUser: updatedTaskByUser,
        });
        if (serverSlotTask) {
          setSlotTask(serverSlotTask);
          slotTaskRef.current = serverSlotTask;
        }
      } catch (error) {
        setSlotTask(prevSlotTask);
        slotTaskRef.current = prevSlotTask;
        throw error;
      }
    },
    [slotId, api, setSlotTask],
  );

  const saveUserTask = useCallback(
    async (userId: string, taskIndex: number, newValue: string) => {
      const id = slotTaskIdRef.current;
      if (!id) return;

      const prevSlotTask = slotTaskRef.current;
      const workSlotTask = prevSlotTask ?? { slotId, taskByUser: [] };
      const taskByUser = Array.isArray(workSlotTask.taskByUser)
        ? workSlotTask.taskByUser
        : [];

      const userIdx = findUserIndex(taskByUser, userId);
      if (userIdx === -1) return;

      const updatedTaskByUser = taskByUser.map((user: any, ui: number) =>
        ui === userIdx
          ? {
              ...user,
              tasks: user.tasks.map((t: any, ti: number) =>
                ti === taskIndex ? { ...t, task: newValue } : t,
              ),
            }
          : user,
      );

      const updatedSlotTask = {
        ...workSlotTask,
        taskByUser: updatedTaskByUser,
      };

      setSlotTask(updatedSlotTask);
      slotTaskRef.current = updatedSlotTask;

      try {
        const serverSlotTask = await api.updateSlotTasks(id, {
          slotId,
          taskByUser: updatedTaskByUser,
        });
        if (serverSlotTask) {
          setSlotTask(serverSlotTask);
          slotTaskRef.current = serverSlotTask;
        }
      } catch (error) {
        setSlotTask(prevSlotTask);
        slotTaskRef.current = prevSlotTask;
        throw error;
      }
    },
    [slotId, api, setSlotTask],
  );

  const deleteUserTask = useCallback(
    async (userId: string, taskIndex: number) => {
      const id = slotTaskIdRef.current;
      if (!id) return;

      const prevSlotTask = slotTaskRef.current;
      const workSlotTask = prevSlotTask ?? { slotId, taskByUser: [] };
      const taskByUser = Array.isArray(workSlotTask.taskByUser)
        ? workSlotTask.taskByUser
        : [];

      const userIdx = findUserIndex(taskByUser, userId);
      if (userIdx === -1) return;

      const updatedTaskByUser = taskByUser.map((user: any, ui: number) =>
        ui === userIdx
          ? {
              ...user,
              tasks: user.tasks.filter(
                (_: any, ti: number) => ti !== taskIndex,
              ),
            }
          : user,
      );

      const updatedSlotTask = {
        ...workSlotTask,
        taskByUser: updatedTaskByUser,
      };

      setSlotTask(updatedSlotTask);
      slotTaskRef.current = updatedSlotTask;

      try {
        const serverSlotTask = await api.updateSlotTasks(id, {
          slotId,
          taskByUser: updatedTaskByUser,
        });
        if (serverSlotTask) {
          setSlotTask(serverSlotTask);
          slotTaskRef.current = serverSlotTask;
        }
      } catch (error) {
        setSlotTask(prevSlotTask);
        slotTaskRef.current = prevSlotTask;
        throw error;
      }
    },
    [slotId, api, setSlotTask],
  );

  const setSlotTaskData = useCallback(
    (newSlotTask: SlotTask | null) => {
      slotTaskRef.current = newSlotTask;
      setSlotTask(newSlotTask);
    },
    [setSlotTask],
  );

  const addUserTask = useCallback(
    async (userId: string, taskValue = '') => {
      const id = slotTaskIdRef.current;
      if (!id) return;

      const prevSlotTask = slotTaskRef.current;
      const workSlotTask = prevSlotTask ?? { slotId, taskByUser: [] };
      const taskByUser = Array.isArray(workSlotTask.taskByUser)
        ? workSlotTask.taskByUser
        : [];

      const userIdx = findUserIndex(taskByUser, userId);

      let updatedTaskByUser;

      if (userIdx === -1) {
        // User not in taskByUser yet — add a new entry
        updatedTaskByUser = [
          ...taskByUser,
          { user: userId, tasks: [{ task: taskValue, completed: false }] },
        ];
      } else {
        updatedTaskByUser = taskByUser.map((user: any, ui: number) =>
          ui === userIdx
            ? {
                ...user,
                tasks: [...user.tasks, { task: taskValue, completed: false }],
              }
            : user,
        );
      }

      const updatedSlotTask = {
        ...workSlotTask,
        taskByUser: updatedTaskByUser,
      };

      setSlotTask(updatedSlotTask);
      slotTaskRef.current = updatedSlotTask;

      try {
        const serverSlotTask = await api.updateSlotTasks(id, {
          slotId,
          taskByUser: updatedTaskByUser,
        });
        if (serverSlotTask) {
          setSlotTask(serverSlotTask);
          slotTaskRef.current = serverSlotTask;
        }
      } catch (error) {
        setSlotTask(prevSlotTask);
        slotTaskRef.current = prevSlotTask;
        throw error;
      }
    },
    [slotId, api, setSlotTask],
  );

  return {
    toggleGlobalTask,
    toggleUserTask,
    saveUserTask,
    deleteUserTask,
    addUserTask,
    updateSlotTaskId,
    setSlotTaskData,
    getSlotTaskId,
  };
}
