export const STATUSES = ["draft", "ready", "active", "review", "done"];

/** Active and in-review tasks both hold their folders. */
export const isInWork = (task) => ["active", "review"].includes(task.status);

/** Dependencies of a task that are not done yet. */
export const openDependencies = (task, tasks) =>
  task.dependsOn.filter((id) => tasks.find((t) => t.id === id)?.status !== "done");
