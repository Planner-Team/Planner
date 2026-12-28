import { covers } from "./paths.mjs";
import { isInWork } from "./status.mjs";

const TASK_BRANCH = /^(?:feature|bugfix|hotfix|refactor|docs|chore)\/t-(\d{3,})-[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PROJECT_BRANCH = /^chore\/(?!t-\d)[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Files a chore branch without a task may change: process and settings, never product code. */
// tasks/** is here only so the old task files can leave dev: the live board is its own branch.
const PROJECT_PATHS = ["docs/**", "scripts/**", ".github/**", ".githooks/**", ".claude/**",
  "team.json", "CLAUDE.md", "README.md", "package.json", ".gitignore", "tasks/**"];

/** `feature/t-012-shift-list` gives `T-012`. Null when the branch has no task. */
export const taskIdOf = (branch) => branch.match(TASK_BRANCH)?.[1].replace(/^/, "T-") ?? null;

/** Every reason this branch may not be merged into its target. */
export function branchErrors({ branch, target, files, task }) {
  if (target === "main")
    return branch === "dev" || branch.startsWith("hotfix/") ? [] : ["ל-main ממזגים רק מ-dev או מ-hotfix/"];
  if (PROJECT_BRANCH.test(branch))
    return files.filter((f) => !PROJECT_PATHS.some((p) => covers(p, f))).map((f) => `ענף chore בלי משימה לא משנה קוד: ${f}`);
  const id = taskIdOf(branch);
  if (!id) return [`שם ענף לא תקין: ${branch} (לדוגמה feature/t-012-shift-list)`];
  if (!task) return [`${id} לא קיימת בלוח`];
  if (!isInWork(task)) return [`${id} לא בעבודה (סטטוס ${task.status})`];
  return files.filter((f) => !task.paths.some((p) => covers(p, f))).map((f) => `${id}: ${f} מחוץ לתחום המשימה`);
}
