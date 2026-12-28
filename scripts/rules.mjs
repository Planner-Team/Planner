// Pure task rules. No file system or git access here.
export const STATUSES = ["draft", "ready", "active", "review", "done"];
export const IN_WORK = ["active", "review"];
const LEAD_PATHS = ["tasks/**", "docs/**", "scripts/**", ".github/**", ".githooks/**", ".claude/**",
  "team.json", "CLAUDE.md", "README.md", "package.json", ".gitignore"];

const isTree = (p) => p.endsWith("/**");
const root = (p) => (isTree(p) ? p.slice(0, -2) : p);

export const validPath = (p) => typeof p === "string" && !p.startsWith("/") && !p.includes("\\") &&
  !root(p).includes("*") && !p.split("/").some((s) => s === ".." || s === "." || s === "");

export function covers(scope, file) {
  const [s, f] = [scope.toLowerCase(), file.toLowerCase()];
  return isTree(s) ? f.startsWith(root(s)) : s === f;
}
export const overlaps = (a, b) => covers(a, root(b)) || covers(b, root(a));
const clash = (a, b) => a.paths.some((p) => b.paths.some((q) => overlaps(p, q)));
const openDeps = (t, tasks) => t.dependsOn.filter((d) => tasks.find((x) => x.id === d)?.status !== "done");

export function checkTasks(tasks, team) {
  const errors = [];
  const ids = new Set();
  const known = (m) => Object.hasOwn(team.members, m);
  for (const t of tasks) {
    const err = (m) => errors.push(`${t.id}: ${m}`);
    if (!/^T-\d{3,}$/.test(t.id ?? "")) err("מזהה לא תקין");
    if (ids.has(t.id)) err("מזהה כפול");
    ids.add(t.id);
    if (!Array.isArray(t.paths) || !t.paths.length || !Array.isArray(t.dependsOn)) {
      err("חסרים paths או dependsOn");
      return errors;
    }
    if (!STATUSES.includes(t.status)) err(`סטטוס לא מוכר ${t.status}`);
    if (t.owner === null ? ![ "draft", "ready" ].includes(t.status) : !known(t.owner)) err(`אחראי לא תקין ${t.owner}`);
    if (!known(t.reviewer)) err(`סוקר לא תקין ${t.reviewer}`);
    if (t.owner === t.reviewer) err("האחראי לא יכול לסקור את עצמו");
    for (const m of [t.owner, t.reviewer])
      if (t.status !== "done" && team.members[m]?.onboarding) err(`${m} בחפיפה, לא מקבל משימות או סקירות`);
    for (const p of t.paths) {
      if (!validPath(p)) err(`נתיב לא תקין ${p} (קובץ מדויק או folder/**)`);
      if (team.members[t.owner]?.docsOnly && !p.startsWith("docs/")) err(`ל-${t.owner} אפשר להקצות רק docs/`);
    }
    if (!t.acceptance?.length) err("חסרים תנאי קבלה");
  }
  for (const t of tasks) {
    for (const d of t.dependsOn) if (!ids.has(d)) errors.push(`${t.id}: תלות לא קיימת ${d}`);
    if ([...IN_WORK, "done"].includes(t.status))
      for (const d of openDeps(t, tasks)) errors.push(`${t.id}: אי אפשר להתחיל לפני ש-${d} הושלמה`);
  }
  const state = new Map();
  const visit = (id) => {
    const t = tasks.find((x) => x.id === id);
    if (!t || state.get(id) === 2) return;
    if (state.get(id) === 1) { errors.push(`תלות מעגלית דרך ${id}`); return; }
    state.set(id, 1);
    t.dependsOn.forEach(visit);
    state.set(id, 2);
  };
  ids.forEach(visit);

  const work = tasks.filter((t) => IN_WORK.includes(t.status));
  work.forEach((a, i) => work.slice(i + 1).forEach((b) => {
    if (clash(a, b)) errors.push(`חפיפה: ${a.id} מול ${b.id}`);
  }));
  for (const m of Object.keys(team.members))
    if (tasks.filter((t) => t.owner === m && t.status === "active").length > team.maxActivePerPerson)
      errors.push(`${m}: יותר מ-${team.maxActivePerPerson} משימות פעילות`);
  return errors;
}

// Why this person cannot start this task now. Empty means they can.
export function reasonsNotToTake(t, who, tasks, team) {
  const m = team.members[who];
  const out = [];
  if (m.onboarding) out.push("בחפיפה");
  if (t.status !== "ready") out.push(t.status === "draft" ? "טרם אושרה על ידי ראש הצוות" : `סטטוס ${t.status}`);
  if (t.owner !== null && t.owner !== who) out.push(`מוקצית ל-${team.members[t.owner].name}`);
  if (t.reviewer === who) out.push("הסוקר לא יכול לבצע");
  if (m.docsOnly && t.paths.some((p) => !p.startsWith("docs/"))) out.push("משימת קוד");
  const deps = openDeps(t, tasks);
  if (deps.length) out.push(`מחכה ל-${deps.join(", ")}`);
  const hit = tasks.filter((x) => x.id !== t.id && IN_WORK.includes(x.status) && clash(t, x));
  if (hit.length) out.push(`חופפת ל-${hit.map((x) => x.id).join(", ")}`);
  if (tasks.filter((x) => x.owner === who && x.status === "active").length >= team.maxActivePerPerson)
    out.push("יש כבר משימה פעילה");
  return out;
}

export function planFor(who, tasks, team) {
  const mine = (s) => tasks.filter((t) => t.owner === who && t.status === s);
  return {
    onboarding: Boolean(team.members[who].onboarding),
    active: mine("active"),
    inReview: mine("review"),
    toReview: tasks.filter((t) => t.reviewer === who && t.status === "review"),
    next: tasks.filter((t) => !reasonsNotToTake(t, who, tasks, team).length)
      .sort((a, b) => Number(b.owner === who) - Number(a.owner === who) || a.id.localeCompare(b.id)),
    waiting: mine("ready").map((t) => ({ ...t, why: reasonsNotToTake(t, who, tasks, team) })).filter((t) => t.why.length),
  };
}

export function transition(action, t, who, tasks, team) {
  if (action === "take") {
    const why = reasonsNotToTake(t, who, tasks, team);
    if (why.length) throw new Error(`${t.id}: ${why.join("; ")}`);
    return { ...t, owner: who, status: "active" };
  }
  if (action === "done") {
    if (!IN_WORK.includes(t.status)) throw new Error(`${t.id}: סטטוס ${t.status}, לא בעבודה`);
    return { ...t, status: "done" };
  }
  const from = { submit: ["active"], release: ["active", "review"] }[action];
  if (!from) throw new Error(`פעולה לא מוכרת ${action}`);
  if (t.owner !== who || !from.includes(t.status)) throw new Error(`${t.id}: לא אפשרי (${t.owner}, ${t.status})`);
  return { ...t, status: action === "submit" ? "review" : "ready" };
}

// baseTask is the task on main, so a branch cannot widen its own scope.
export function checkBranch(branch, files, baseTask) {
  if (branch.startsWith("lead/"))
    return files.filter((f) => !LEAD_PATHS.some((p) => covers(p, f))).map((f) => `ענף lead/ לא משנה קוד: ${f}`);
  const id = branch.match(/^(T-\d{3,})\/[a-z0-9-]+$/)?.[1];
  if (!id) return [`שם ענף לא תקין: ${branch} (לדוגמה T-012/shift-list)`];
  if (!baseTask) return [`${id} לא קיימת ב-main`];
  if (!IN_WORK.includes(baseTask.status)) return [`${id} לא בעבודה (סטטוס ${baseTask.status})`];
  return files.filter((f) => !baseTask.paths.some((p) => covers(p, f))).map((f) => `${id}: ${f} מחוץ לתחום המשימה`);
}
