// Usage: node scripts/tasks.mjs <check|board|today|take|submit|release|done|setup> [--as NAME] [--task T-001]
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { checkBranch, checkTasks, planFor, transition } from "./rules.mjs";

const REMOTE = "refs/remotes/origin/main";
const action = process.argv[2];
const arg = (n) => { const i = process.argv.indexOf(n); return i < 0 ? undefined : process.argv[i + 1]; };
const git = (args, cwd) => execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
const fail = (m) => { console.error(`✗ ${m}`); process.exit(1); };

function load(dir) {
  const team = JSON.parse(readFileSync(path.join(dir, "team.json"), "utf8"));
  const tasks = readdirSync(path.join(dir, "tasks")).filter((f) => f.endsWith(".json")).sort().map((f) => {
    const t = JSON.parse(readFileSync(path.join(dir, "tasks", f), "utf8"));
    if (`${t.id}.json` !== f) throw new Error(`${f}: שם הקובץ לא תואם למזהה ${t.id}`);
    return t;
  });
  return { team, tasks };
}
const assertValid = ({ tasks, team }) => {
  const e = checkTasks(tasks, team);
  if (e.length) throw new Error(e.join("\n✗ "));
};

// Run fn on a clean copy of the latest main, never on the developer's working files.
function onMain(fn) {
  git(["fetch", "-q", "origin", "+refs/heads/main:" + REMOTE]);
  const parent = mkdtempSync(path.join(tmpdir(), "planner-"));
  const dir = path.join(parent, "main");
  git(["worktree", "add", "-q", "--detach", dir, REMOTE]);
  try { return fn(dir); } finally {
    git(["worktree", "remove", "--force", dir]);
    rmSync(parent, { recursive: true, force: true });
  }
}

function whoami(team) {
  let who = arg("--as");
  if (!who) try { who = git(["config", "planner.user"]).trim(); } catch { /* not set up */ }
  if (!who || !Object.hasOwn(team.members, who))
    fail(`מי אתה? הוסף --as עם אחד מאלה: ${Object.keys(team.members).join(", ")}`);
  return who;
}

// main is the lock: if someone pushed first, git rejects this push and we re-check against the new state.
function update(act) {
  const id = arg("--task");
  if (!/^T-\d{3,}$/.test(id ?? "")) fail("חסר --task, לדוגמה --task T-002");
  for (let attempt = 1; attempt <= 5; attempt++) {
    const saved = onMain((dir) => {
      const data = load(dir);
      const who = act === "done" ? null : whoami(data.team);
      const t = data.tasks.find((x) => x.id === id);
      if (!t) throw new Error(`${id} לא קיימת`);
      const next = transition(act, t, who, data.tasks, data.team);
      assertValid({ team: data.team, tasks: data.tasks.map((x) => (x.id === id ? next : x)) });
      writeFileSync(path.join(dir, "tasks", `${id}.json`), `${JSON.stringify(next, null, 2)}\n`);
      git(["add", `tasks/${id}.json`], dir);
      git(["commit", "-q", "-m", `${id}: ${act}${who ? ` (${who})` : ""}`], dir);
      try { git(["push", "-q", "origin", "HEAD:refs/heads/main"], dir); return next; } catch (e) {
        if (/fetch first|non-fast-forward|cannot lock ref|failed to update ref/.test(e.stderr)) return null;
        throw new Error(`הדחיפה ל-main נכשלה:\n${e.stderr}`);
      }
    });
    if (saved) { console.log(`✓ ${id} ${saved.status}: ${saved.title}\nתיקיות: ${saved.paths.join(", ")}`); return; }
  }
  fail("main השתנה שוב ושוב. נסה שוב בעוד רגע");
}

const line = (t) => `  ${t.id} ${t.title}`;
function today({ team, tasks }) {
  const who = whoami(team);
  const p = planFor(who, tasks, team);
  console.log(`${team.members[who].name}, ${team.members[who].role}`);
  if (p.onboarding) { console.log("בחפיפה. אין משימות מקצועיות בשלב הזה."); return; }
  const show = (h, l, f = line) => l.length && console.log(`${h}\n${l.map(f).join("\n")}`);
  show("מחכים לסקירה שלך:", p.toReview);
  show("בעבודה:", p.active, (t) => `${line(t)}\n    תיקיות: ${t.paths.join(", ")}\n${t.acceptance.map((a) => `    - ${a}`).join("\n")}`);
  show("שלך, בסקירה אצל אחר:", p.inReview);
  show("אפשר להתחיל:", p.next);
  show("שלך, עדיין מחכה:", p.waiting, (t) => `${line(t)} (${t.why.join("; ")})`);
  if (!p.active.length && !p.next.length) console.log("אין משימה פנויה. צריך לפנות לראש הצוות.");
}
function board({ team, tasks }) {
  for (const t of tasks) console.log(`${t.id}  ${t.status.padEnd(6)}  ${team.members[t.owner]?.name ?? "פנויה"}  ${t.title}`);
}

try {
  if (action === "check") {
    const data = load(".");
    assertValid(data);
    const [branch, base] = [arg("--branch"), arg("--base")];
    if (branch && base) {
      const files = git(["diff", "--name-only", "--no-renames", "-z", `${base}...HEAD`]).split("\0").filter(Boolean);
      const id = branch.split("/")[0];
      let baseTask;
      if (/^T-\d{3,}$/.test(id)) try { baseTask = JSON.parse(git(["show", `${base}:tasks/${id}.json`])); } catch { /* missing on main */ }
      const e = checkBranch(branch, files, baseTask);
      if (e.length) throw new Error(e.join("\n✗ "));
    }
    console.log("✓ אין חפיפות");
  } else if (action === "today") onMain((d) => today(load(d)));
  else if (action === "board") onMain((d) => board(load(d)));
  else if (["take", "submit", "release", "done"].includes(action)) update(action);
  else if (action === "setup") {
    const who = whoami(load(".").team);
    git(["config", "planner.user", who]);
    git(["config", "core.hooksPath", ".githooks"]);
    console.log(`✓ מוכן לעבודה: ${who}`);
  } else fail("פקודה לא מוכרת. אפשרויות: check, board, today, take, submit, release, done, setup");
} catch (e) { fail(e.stderr || e.message); }
