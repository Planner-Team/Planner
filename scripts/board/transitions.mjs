import { blockersFor } from "./plan.mjs";
import { isInWork } from "./status.mjs";

/** Claim a task and lock its folders. */
function take(task, who, tasks, team) {
  const blockers = blockersFor(task, who, tasks, team);
  if (blockers.length) throw new Error(`${task.id}: ${blockers.join("; ")}`);
  return { ...task, owner: who, status: "active" };
}

/** Move the owner's task on, if it is in one of the allowed statuses. */
const ownerMove = (from, to) => (task, who) => {
  if (task.owner !== who || !from.includes(task.status))
    throw new Error(`${task.id}: לא אפשרי (אחראי ${task.owner}, סטטוס ${task.status})`);
  return { ...task, status: to };
};

/** Close a task after its PR was merged. */
function done(task) {
  if (!isInWork(task)) throw new Error(`${task.id}: סטטוס ${task.status}, לא בעבודה`);
  return { ...task, status: "done" };
}

export const TRANSITIONS = {
  take,
  submit: ownerMove(["active"], "review"),
  release: ownerMove(["active", "review"], "ready"),
  done,
};
