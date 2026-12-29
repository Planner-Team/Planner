import { useEffect, useState, useMemo } from 'react';
import style from './TaskModal.module.css';
import { SlotTask, UserInfo } from '../../../utils/types';
import { EditFilled } from '@ant-design/icons';
import { observer } from 'mobx-react';
import TaskInput from './TaskInput/TaskInput';
import { getTextColor } from '../../../utils/getTextColor';
import UserDetails from './UserDetails/UserDetails';
import { useTaskManagement } from './hooks/useTaskManagement';
import { useAppState } from '../../../state/appState';
import { calendarUIStore } from '../../../state/CalendarUIStore';

type Props = {
  slotTask: SlotTask | null;
  slot: any;
  userInfo: UserInfo | null;
  handleCloseModal?: () => void;
  typeOfShift?: string | null;
  /** Start with every participant's tasks panel expanded. */
  expandAllUsers?: boolean;
};

const TaskModal = observer((props: Props) => {
  const appState = useAppState();

  // Callers hold a snapshot of the slot (e.g. selectedSlot in AssignPage), so a
  // save that refreshes appState.teamSlots would not reach the modal on reopen.
  // Prefer the live store entry whenever this slot is present there.
  const findLiveSlot = () => {
    const id = props.slot?._id?.toString();
    if (!id) return props.slot;
    return (
      appState.teamSlots?.find((s) => s._id?.toString() === id) ?? props.slot
    );
  };
  const sourceSlot = findLiveSlot();
  const [localSlot, setLocalSlot] = useState<any>(sourceSlot);
  const [localSlotTask, setLocalSlotTask] = useState<SlotTask | null>(props.slotTask);
  const [activeKey, setActiveKey] = useState<string[]>([]);
  const [editNote, setEditNote] = useState<boolean>(false);
  const [editNoteText, setEditNoteText] = useState<string>('');

  const role = props.userInfo?.role;
  const isAdmin = role === 'admin' || role === 'teamLead';
  const readonly = role === 'readonly';
  // Mirrors the backend updateSlot permission for team-lead notes.
  const canEditNote = [
    'admin',
    'teamLead',
    'departmentLead',
    'departmentHead',
  ].includes(role ?? '');
  const canViewNote =
    canEditNote || readonly || role === 'readonlyLead';

  const shiftColor = localSlot?.shift?.color || 'var(--selected)';
  const textColor = getTextColor(shiftColor);
  const slotTaskCache = appState.slotTaskCache;

const slotSignature = useMemo(
  () =>
    [
      sourceSlot?._id,
      sourceSlot?.shift?.startTime,
      sourceSlot?.shift?.endTime,
      sourceSlot?.teamLeadNote,
      sourceSlot?.users?.map((u: any) => u._id ?? u).join(','),
      JSON.stringify(sourceSlot?.globalTasks ?? []),
    ].join('|'),
  [sourceSlot],
);

useEffect(() => {
  setLocalSlot(sourceSlot);

  const slotId = sourceSlot?._id?.toString();
  const cached = slotId ? slotTaskCache[slotId] : undefined;

  setLocalSlotTask(cached !== undefined ? cached : props.slotTask ?? null);
  setEditNoteText(sourceSlot?.teamLeadNote ?? '');
  setEditNote(false);
}, [slotSignature, slotTaskCache, props.slotTask, appState.taskLoading]);
  
  const slotUserIdsKey = (props.slot?.users ?? [])
    .map((u: any) => String(u._id))
    .join(',');

  useEffect(() => {
    if (props.expandAllUsers) {
      setActiveKey(
        (props.slot?.users ?? [])
          .map((u: any) => (u._id != null ? String(u._id) : ''))
          .filter(Boolean),
      );
    } else {
      setActiveKey([]);
    }
  }, [props.slot?._id, props.expandAllUsers, slotUserIdsKey]);

  const globalTasks = useMemo(() => localSlot?.globalTasks ?? [], [localSlot]);

  const api = {
    updateSlot: (slot: any, slotId: string) =>
      appState.updateSlot(slot, slotId),
    updateSlotTasks: (slotTaskId: string, data: any) =>
      appState.updateSlotTasks(slotTaskId, data),
    createSlotTask: (slotId: string, tasks: any[], slotDate: Date) =>
      appState.createSlotTask(slotId, tasks, slotDate),
    updateElectronSlot: (globalTaskId: string, completed: boolean) => 
      appState.updateSlotElectron(completed, globalTaskId)
  };

  const taskMgr = useTaskManagement({
    slotId: localSlot?._id,
    slotTaskId: localSlotTask?._id?.toString() ?? null,
    slot: localSlot,
    slotTask: localSlotTask,
    api,
    setSlot: setLocalSlot,
    setSlotTask: setLocalSlotTask,
    isReadonly: readonly
  });

  const userTaskList = useMemo(() => {
  const usersFromSlot = localSlot?.users ?? [];

  const taskByUser: any[] = Array.isArray(localSlotTask?.taskByUser)
    ? localSlotTask!.taskByUser
    : [];

  const sameUser = (entryUser: any, user: any) => {
    const entryId = entryUser?._id?.toString() ?? entryUser?.toString?.();
    const userId = user?._id?.toString() ?? user?.toString?.();
    return (
      (entryId != null && entryId === userId) ||
      (user?.username != null && entryUser?.username === user.username)
    );
  };

  const matchedEntries = new Set<any>();
  const rows = usersFromSlot.map((user: any) => {
    const entries = taskByUser.filter((entry: any) => {
      if (!sameUser(entry?.user, user)) return false;
      matchedEntries.add(entry);
      return true;
    });
    return { user, tasks: entries.flatMap((entry: any) => entry?.tasks ?? []) };
  });

  // A task can belong to a persona that is not present in the slot's users
  // array; still show it rather than opening an apparently task-less shift.
  taskByUser.forEach((entry: any) => {
    if (matchedEntries.has(entry)) return;
    const entryUser =
      entry?.user && typeof entry.user === 'object'
        ? entry.user
        : { _id: entry?.user };
    rows.push({ user: entryUser, tasks: entry?.tasks ?? [] });
  });

  return rows;
}, [localSlot, localSlotTask]);

  // Tour-driven: expand the first participant so their tasks and "add task"
  // controls are visible.
  useEffect(() => {
    if (calendarUIStore.tourExpandUserToken === 0) return;
    if (props.expandAllUsers) return;
    const firstUserId = userTaskList[0]?.user?._id;
    setActiveKey(firstUserId != null ? [String(firstUserId)] : []);
  }, [calendarUIStore.tourExpandUserToken]);

  // ---------- Team lead note ----------

  const handleNoteBlur = async () => {
    setEditNote(false);
    if (!canEditNote || !localSlot?._id) return;

    const nextNote = editNoteText;
    if (nextNote === (localSlot.teamLeadNote ?? '')) return;

    const updatedSlot = { ...localSlot, teamLeadNote: nextNote };
    setLocalSlot(updatedSlot);
    await api.updateSlot(updatedSlot, localSlot._id);
  };

  const handleNoteKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (e.key === 'Enter' && canEditNote) {
      e.preventDefault();
      e.stopPropagation();
      // Blur saves the note (including clearing it) and closes the editor.
      e.currentTarget.blur();
    }
  };

  // ---------- User tasks, including creation of a new SlotTask ----------

  const handleUserTaskAdd = async (userId: string, taskValue: string) => {
  if (!taskValue?.trim()) return;

  if (!localSlotTask?._id) {
    const usersToCreate = userTaskList.map((u) => u.user);

    const targetIndex = usersToCreate.findIndex(
      (user: any) =>
        user._id?.toString() === userId || user?.toString() === userId,
    );

    if (targetIndex === -1) return;

    const taskByUser = usersToCreate.map((user: any, index: number) => ({
      user: user._id ?? user,
      tasks:
        index === targetIndex
          ? [{ task: taskValue.trim(), completed: false }]
          : [],
    }));

    const created = await api.createSlotTask(
      localSlot._id,
      taskByUser,
      new Date(localSlot.date),
    );

    if (created) {
      setLocalSlotTask(created);
      if (localSlot?._id) {
        appState.cacheSlotTask(localSlot._id.toString(), created);
      }
    }

    return;
  }

  await taskMgr.addUserTask(userId, taskValue.trim());
};

  const togglePanel = (userId: string) => {
    setActiveKey((prev) =>
      prev.includes(userId)
        ? prev.filter((k) => k !== userId)
        : [...prev, userId],
    );
  }; // activeKey always stores user ids as strings

  return (
    <div
      className={style.container}
      data-tour="task-modal"
      style={{ border: `1px solid ${shiftColor}` }}
      onClick={(e) => e.stopPropagation()}
    >
      <div
        className={style.header}
        style={{ backgroundColor: shiftColor }}
      >
        <div className={style.titleRow}>
          <h2 className={style.title} style={{ color: textColor }}>
            {localSlot?.shift?.title}
          </h2>

          {localSlot?.shift?.notes && (
            <span className={style.shiftNotes} style={{ color: textColor }}>
              {localSlot.shift.notes}
            </span>
          )}

          <span className={style.timeBadge} style={{ color: textColor }}>
            {localSlot?.shift?.startTime} - {localSlot?.shift?.endTime}
          </span>
        </div>
      </div>

      <>
        {canViewNote && (
          <div className={style.teamLeadNoteWrapper}>
            {canEditNote && editNote ? (
              <input
                className={style.teamLeadNoteInput}
                value={editNoteText}
                onChange={(e) => setEditNoteText(e.target.value)}
                maxLength={50}
                autoFocus
                onBlur={handleNoteBlur}
                onKeyDown={handleNoteKeyDown}
              />
            ) : (
              <div
                className={style.teamLeadNoteDisplay}
                onClick={canEditNote ? () => setEditNote(true) : undefined}
              >
                {canEditNote && (
                  <EditFilled
                    style={{ marginLeft: '0.5rem', fontSize: '0.75rem' }}
                  />
                )}
                {editNoteText ||
                  (!canEditNote ? 'אין הערת ראש' : 'הוסף הערת ראש...')}
              </div>
            )}
          </div>
        )}

        <div className={style.content}>
          {readonly ? (
            <>
              {/* Users — collapsed by default */}
              <div className={style.section}>
                <h3 className={style.sectionTitle}>נוכחים</h3>
                <div className={style.usersList}>
                  {userTaskList.map((userTask: any) => (
                    <UserDetails
                      key={userTask.user._id}
                      singleUserTask={userTask}
                      isExpanded={false}
                      onToggle={undefined}
                      isAdmin={false}
                      typeOfShift={props.typeOfShift!}
                      showTasks={false}
                    />
                  ))}
                </div>
              </div>

              {/* Global tasks — only if they exist */}
              {globalTasks.length > 0 && (
                <div className={style.section}>
                  <h3 className={style.sectionTitle}>משימות כלליות</h3>
                  <div className={style.globalTasksList}>
                    {globalTasks.map((task: any, taskIndex: number) => (
                      <TaskInput
                        key={task._id ?? taskIndex}
                        value={task.task}
                        checked={task.completed}
                        editable={isAdmin}
                        onCheckedChange={(checked) =>
                          taskMgr.toggleGlobalTask(taskIndex, checked)
                        }
                        onEnterPress={() => { }}
                        onDelete={() => { }}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* User tasks — TaskInputs only */}
              <div className={style.section}>
                <h3 className={style.sectionTitle}>משימות אישיות</h3>
                <div className={style.usersList}>
                  {userTaskList.flatMap((userTask: any, userIndex: number) =>
                    userTask.tasks.map((task: any, taskIndex: number) => (
                      <TaskInput
                        key={`${userTask.user._id}-${taskIndex}`}
                        value={task.task}
                        checked={task.completed}
                        editable={false}
                        onCheckedChange={(checked) =>
                          taskMgr.toggleUserTask(
                            userTask.user._id?.toString(),
                            taskIndex,
                            checked,
                          )
                        }
                        onEnterPress={(newValue) =>
                          taskMgr.saveUserTask(
                            userTask.user._id?.toString(),
                            taskIndex,
                            newValue!,
                          )
                        }
                      />
                    )),
                  )}
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Admin / teamLead — original order */}

              {/* Global tasks — only if they exist */}
              {globalTasks.length > 0 && (
                <div className={style.section}>
                  <h3 className={style.sectionTitle}>משימות כלליות</h3>
                  <div className={style.globalTasksList}>
                    {globalTasks.map((task: any, taskIndex: number) => (
                      <TaskInput
                        key={taskIndex}
                        value={task.task}
                        checked={task.completed}
                        editable={false}
                        onCheckedChange={(checked) =>
                          taskMgr.toggleGlobalTask(taskIndex, checked)
                        }
                        onEnterPress={() => { }}
                      />
                    ))}
                  </div>
                </div>
              )}

        
              {userTaskList.map((userTask: any, index: number) =>
                props.typeOfShift === 'shift' ? (
                  <UserDetails
                    key={userTask.user._id}
                    typeOfShift={props.typeOfShift!}
                    singleUserTask={userTask}
                    isExpanded={activeKey.includes(String(userTask.user._id))}
                    shiftColor={shiftColor}
                    isAdmin={isAdmin}
                    tourTarget={index === 0}
                    onToggle={() => togglePanel(String(userTask.user._id))}
                    onTaskChecked={(checked, taskIndex) =>
                      taskMgr.toggleUserTask(
                        userTask.user._id?.toString(),
                        taskIndex,
                        checked,
                      )
                    }
                    onSaveTask={(taskIndex, newValue) =>
                      taskMgr.saveUserTask(
                        userTask.user._id?.toString(),
                        taskIndex,
                        newValue,
                      )
                    }
                    onDeleteTask={(taskIndex) =>
                      taskMgr.deleteUserTask(
                        userTask.user._id?.toString(),
                        taskIndex,
                      )
                    }
                    onAddTask={(taskValue) =>
                      handleUserTaskAdd(
                        userTask.user._id?.toString(),
                        taskValue,
                      )
                    }
                  />
                ) : (
                  <UserDetails
                    key={userTask.user._id}
                    typeOfShift={props.typeOfShift!}
                    singleUserTask={userTask}
                    isExpanded={false}
                    isAdmin={isAdmin}
                    showTasks={false}
                  />
                ),
              )}
            </>
          )}
        </div>
      </>
    </div>
  );
});

export default TaskModal;