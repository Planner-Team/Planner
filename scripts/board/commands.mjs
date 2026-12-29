import { branchErrors, taskIdOf } from "./branches.mjs";
import { changedFiles, git, gitConfig, hooksDir, pushBoard, withBoard } from "./git.mjs";
import { mergedTaskBranch } from "./merged-pr.mjs";
import { planFor } from "./plan.mjs";
import { formatBoard, formatPlan } from "./print.mjs";
import { loadTasks, loadTeam, saveTask, taskFile } from "./store.mjs";
import { TRANSITIONS } from "./transitions.mjs";
import { boardErrors } from "./validate.mjs";

const MAX_ATTEMPTS = 5;

/** Stop with every message in the list. */
function assertNone(errors) {
  if (errors.length) throw new Error(errors.join("\n✗ "));
}

/** The person running the command, from --as or from setup. */
function currentUser(team, name = gitConfig("planner.user")) {
  if (!name || !Object.hasOwn(team.members, name))
    throw new Error(`מי אתה? הוסף --as עם אחד מאלה: ${Object.keys(team.members).join(", ")}`);
  return name;
}

/** Remember who works on this computer and turn on the push guard. */
export function setup({ as }) {
  const who = currentUser(loadTeam(), as);
  git(["config", "planner.user", who]);
  git(["config", "core.hooksPath", hooksDir()]);
  return `✓ מוכן לעבודה: ${who}`;
}

export function today({ as }) {
  const team = loadTeam();
  const who = currentUser(team, as);
  return withBoard((dir) => formatPlan(team.members[who], planFor(who, loadTasks(dir), team)));
}

export const board = () => withBoard((dir) => formatBoard(loadTasks(dir), loadTeam()));

/** Validate the board and, for a PR, the branch name and the files it changed. */
export function check({ branch, target }) {
  const team = loadTeam();
  return withBoard((dir) => {
    const tasks = loadTasks(dir);
    assertNone(boardErrors(tasks, team));
    if (branch && target) {
      const task = tasks.find((t) => t.id === taskIdOf(branch));
      assertNone(branchErrors({ branch, target, files: changedFiles(`origin/${target}`), task }));
    }
    return "✓ אין חפיפות";
  });
}

/** One try at a status change. Null when someone else updated the board first. */
function tryTransition(action, id, who, team) {
  return withBoard((dir) => {
    const tasks = loadTasks(dir);
    const task = tasks.find((t) => t.id === id);
    if (!task) throw new Error(`${id} לא קיימת בלוח`);
    const next = TRANSITIONS[action](task, who, tasks, team);
    assertNone(boardErrors(tasks.map((t) => (t.id === id ? next : t)), team));
    saveTask(dir, next);
    return pushBoard(dir, taskFile(id), `chore(board): ${action} ${id}`) ? next : null;
  });
}

/** The task to change. `done` takes it only from the merged PR, never from an argument. */
const targetTask = (action, id, branch) =>
  action === "done" ? taskIdOf(mergedTaskBranch()) : id ?? (branch && taskIdOf(branch));

/** Change a task's status. Git accepts one push at a time, so a lost race is checked again on the new state. */
export const transition = (action) => ({ as, task: id, branch }) => {
  const team = loadTeam();
  const who = action === "done" ? null : currentUser(team, as);
  const target = targetTask(action, id, branch);
  if (!/^T-\d{3,}$/.test(target ?? "")) throw new Error("חסר --task, לדוגמה --task T-002");
  for (let i = 0; i < MAX_ATTEMPTS; i++) {
    const saved = tryTransition(action, target, who, team);
    if (saved) return `✓ ${saved.id} ${saved.status}: ${saved.title}\nתיקיות: ${saved.paths.join(", ")}`;
  }
  throw new Error("הלוח השתנה שוב ושוב. נסה שוב בעוד רגע");
};
