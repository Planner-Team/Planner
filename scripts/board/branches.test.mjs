import assert from "node:assert/strict";
import { test } from "node:test";
import { branchErrors, taskIdOf } from "./branches.mjs";
import { task } from "./fixtures.mjs";

const errors = (branch, files = [], t = task(1, { status: "active" }), target = "dev") =>
  branchErrors({ branch, target, files, task: t });

test("task id from the branch name", () => {
  assert.equal(taskIdOf("feature/t-012-shift-list"), "T-012");
  for (const b of ["feature/shift-list", "T-012/x", "feature/t-012", "feature/t-012-Shift"]) assert.equal(taskIdOf(b), null);
});
test("a task branch stays in its folders", () => {
  assert.deepEqual(errors("feature/t-001-x", ["src/1/a.ts"]), []);
  assert.match(errors("feature/t-001-x", ["src/2/a.ts"])[0], /מחוץ לתחום/);
  assert.match(errors("feature/t-001-x", [], null)[0], /לא קיימת/);
  assert.match(errors("feature/t-001-x", [], task(1))[0], /לא בעבודה/);
});
test("a chore branch without a task never touches product code", () => {
  assert.deepEqual(errors("chore/team-standards", ["docs/a.md"]), []);
  assert.match(errors("chore/team-standards", ["src/1/a.ts"])[0], /לא משנה קוד/);
});
test("only dev and hotfix reach main", () => {
  assert.deepEqual(errors("dev", ["src/a.ts"], null, "main"), []);
  assert.deepEqual(errors("hotfix/t-001-login", [], null, "main"), []);
  assert.equal(errors("feature/t-001-x", [], null, "main").length, 1);
});
