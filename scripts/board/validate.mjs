import { isValidPath, tasksOverlap } from "./paths.mjs";
import { STATUSES, isInWork, openDependencies } from "./status.mjs";

/** Fields that every other check relies on. */
function shapeErrors(t) {
  const errors = [];
  if (!/^T-\d{3,}$/.test(t.id ?? "")) errors.push("מזהה לא תקין");
  if (!STATUSES.includes(t.status)) errors.push(`סטטוס לא מוכר ${t.status}`);
  if (!Array.isArray(t.paths) || !t.paths.length) errors.push("חסר paths");
  if (!Array.isArray(t.dependsOn)) errors.push("חסר dependsOn");
  if (!Array.isArray(t.acceptance) || !t.acceptance.length) errors.push("חסרים תנאי קבלה");
  return errors.map((e) => `${t.id}: ${e}`);
}

/** Owner and reviewer exist, differ, and are allowed to take work. */
function peopleErrors(t, team) {
  const errors = [];
  const known = (m) => Object.hasOwn(team.members, m);
  const unassigned = t.owner === null && ["draft", "ready"].includes(t.status);
  if (!unassigned && !known(t.owner)) errors.push(`אחראי לא תקין ${t.owner}`);
  if (!known(t.reviewer)) errors.push(`סוקר לא תקין ${t.reviewer}`);
  if (t.owner === t.reviewer) errors.push("האחראי לא יכול לסקור את עצמו");
  for (const m of [t.owner, t.reviewer])
    if (t.status !== "done" && team.members[m]?.onboarding) errors.push(`${m} בחפיפה, לא מקבל משימות או סקירות`);
  return errors.map((e) => `${t.id}: ${e}`);
}

/** Paths are well formed and fit the owner's role. */
function scopeErrors(t, team) {
  const docsOnly = team.members[t.owner]?.docsOnly;
  return t.paths.flatMap((p) => [
    ...(isValidPath(p) ? [] : [`${t.id}: נתיב לא תקין ${p} (קובץ מדויק או folder/**)`]),
    ...(docsOnly && !p.startsWith("docs/") ? [`${t.id}: ל-${t.owner} אפשר להקצות רק docs/`] : []),
  ]);
}

/** Dependencies exist, are done before work starts, and never form a cycle. */
function dependencyErrors(tasks) {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const errors = byId.size === tasks.length ? [] : ["יש מזהה משימה כפול"];
  for (const t of tasks) {
    for (const d of t.dependsOn) if (!byId.has(d)) errors.push(`${t.id}: תלות לא קיימת ${d}`);
    if (isInWork(t) || t.status === "done")
      for (const d of openDependencies(t, tasks)) errors.push(`${t.id}: אי אפשר להתחיל לפני ש-${d} הושלמה`);
  }
  const state = new Map();
  const visit = (id) => {
    if (!byId.has(id) || state.get(id) === "done") return;
    if (state.get(id) === "open") { errors.push(`תלות מעגלית דרך ${id}`); return; }
    state.set(id, "open");
    byId.get(id).dependsOn.forEach(visit);
    state.set(id, "done");
  };
  byId.forEach((_, id) => visit(id));
  return errors;
}

/** No shared folders between open tasks, and no one above the active limit. */
function workloadErrors(tasks, team) {
  const work = tasks.filter(isInWork);
  const clashes = work.flatMap((a, i) => work.slice(i + 1).filter((b) => tasksOverlap(a, b))
    .map((b) => `חפיפה: ${a.id} מול ${b.id}`));
  const overloaded = Object.keys(team.members)
    .filter((m) => tasks.filter((t) => t.owner === m && t.status === "active").length > team.maxActivePerPerson)
    .map((m) => `${m}: יותר מ-${team.maxActivePerPerson} משימות פעילות`);
  return [...clashes, ...overloaded];
}

/** Every problem on the board. An empty list means the board is valid. */
export function boardErrors(tasks, team) {
  const shape = tasks.flatMap(shapeErrors);
  if (shape.length) return shape;
  return [
    ...tasks.flatMap((t) => [...peopleErrors(t, team), ...scopeErrors(t, team)]),
    ...dependencyErrors(tasks),
    ...workloadErrors(tasks, team),
  ];
}
