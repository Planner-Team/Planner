import assert from "node:assert/strict";
import { test } from "node:test";
import { checkBranch, checkTasks, overlaps, planFor, transition, validPath } from "./rules.mjs";

const team = { maxActivePerPerson: 1, members: { a: { name: "a" }, b: { name: "b" }, c: { name: "c" },
  p: { name: "p", docsOnly: true }, n: { name: "n", onboarding: true } } };
const task = (n, o = {}) => ({ id: `T-00${n}`, owner: "a", reviewer: "b", status: "ready", dependsOn: [],
  paths: [`src/${n}/**`], acceptance: ["ok"], ...o });
const has = (errs, s) => assert.ok(errs.some((e) => e.includes(s)), errs.join("\n"));

test("overlap and path syntax", () => {
  assert.ok(overlaps("src/**", "src/x/**") && overlaps("src/x/a.ts", "src/X/**"));
  assert.ok(!overlaps("src/shift/**", "src/shifts/**"));
  assert.ok(validPath("src/x/**"));
  for (const p of ["/src", "../x", "src/*.ts", "**", "src//x"]) assert.ok(!validPath(p), p);
});
test("board rules", () => {
  assert.deepEqual(checkTasks([task(1), task(2)], team), []);
  has(checkTasks([task(1, { status: "review" }), task(2, { owner: "c", status: "active", paths: ["src/1/x.ts"] })], team), "חפיפה");
  has(checkTasks([task(1, { status: "active" }), task(2, { status: "active" })], team), "משימות פעילות");
  has(checkTasks([task(1), task(2, { status: "active", dependsOn: ["T-001"] })], team), "לפני");
  has(checkTasks([task(1, { dependsOn: ["T-002"] }), task(2, { dependsOn: ["T-001"] })], team), "מעגלית");
  has(checkTasks([task(1, { owner: "p" })], team), "docs/");
});
test("onboarding member gets no work and no reviews", () => {
  has(checkTasks([task(1, { owner: "n" })], team), "בחפיפה");
  has(checkTasks([task(1, { reviewer: "n" })], team), "בחפיפה");
  const p = planFor("n", [task(1, { owner: null })], team);
  assert.ok(p.onboarding && !p.next.length);
  assert.throws(() => transition("take", task(1, { owner: null }), "n", [], team), /בחפיפה/);
});
test("next task skips drafts, open dependencies, overlaps and other people's tasks", () => {
  const tasks = [task(1, { status: "active", owner: "c" }), task(2, { status: "draft" }),
    task(3, { dependsOn: ["T-001"] }), task(4, { paths: ["src/1/a/**"] }), task(5, { owner: "b", reviewer: "c" }),
    task(6, { owner: null }), task(7)];
  assert.deepEqual(planFor("a", tasks, team).next.map((t) => t.id), ["T-007", "T-006"]);
});
test("status changes", () => {
  const t = transition("take", task(1, { owner: null }), "a", [task(1, { owner: null })], team);
  assert.deepEqual([t.owner, t.status], ["a", "active"]);
  assert.equal(transition("submit", t, "a", [t], team).status, "review");
  assert.throws(() => transition("submit", t, "c", [t], team));
  assert.throws(() => transition("done", task(1), null, [], team));
});
test("branch scope", () => {
  const t = task(1, { status: "active" });
  assert.deepEqual(checkBranch("T-001/fix", ["src/1/a.ts"], t), []);
  has(checkBranch("T-001/fix", ["tasks/T-001.json"], t), "מחוץ לתחום");
  has(checkBranch("T-001/fix", [], undefined), "לא קיימת");
  has(checkBranch("my-branch", [], undefined), "שם ענף");
  has(checkBranch("lead/plan", ["src/1/a.ts"], undefined), "לא משנה קוד");
});
