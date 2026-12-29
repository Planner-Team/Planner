import { tasksOverlap } from "./paths.mjs";
import { isInWork, openDependencies } from "./status.mjs";

/** Why this person cannot start this task now. Empty means they can. */
export function blockersFor(task, who, tasks, team) {
  const member = team.members[who];
  const deps = openDependencies(task, tasks);
  const clashes = tasks.filter((t) => t.id !== task.id && isInWork(t) && tasksOverlap(task, t));
  const activeCount = tasks.filter((t) => t.owner === who && t.status === "active").length;
  return [
    member.onboarding && "בחפיפה",
    task.status === "draft" && "טרם אושרה על ידי שלום או חיים",
    !["draft", "ready"].includes(task.status) && `סטטוס ${task.status}`,
    task.owner !== null && task.owner !== who && `מוקצית ל-${team.members[task.owner].name}`,
    task.reviewer === who && "הסוקר לא יכול לבצע",
    member.docsOnly && task.paths.some((p) => !p.startsWith("docs/")) && "משימת קוד",
    deps.length > 0 && `מחכה ל-${deps.join(", ")}`,
    clashes.length > 0 && `חופפת ל-${clashes.map((t) => t.id).join(", ")}`,
    activeCount >= team.maxActivePerPerson && "יש כבר משימה פעילה",
  ].filter(Boolean);
}

/** A person's day: reviews first, then current work, then what can start. */
export function planFor(who, tasks, team) {
  const mine = (status) => tasks.filter((t) => t.owner === who && t.status === status);
  const blockers = (t) => blockersFor(t, who, tasks, team);
  return {
    onboarding: Boolean(team.members[who].onboarding),
    toReview: tasks.filter((t) => t.reviewer === who && t.status === "review"),
    active: mine("active"),
    inReview: mine("review"),
    next: tasks.filter((t) => !blockers(t).length)
      .sort((a, b) => Number(b.owner === who) - Number(a.owner === who) || a.id.localeCompare(b.id)),
    waiting: mine("ready").map((t) => ({ ...t, blockers: blockers(t) })).filter((t) => t.blockers.length),
  };
}
