import assert from "node:assert/strict";
import { test } from "node:test";
import { task, team } from "./fixtures.mjs";
import { planFor } from "./plan.mjs";
import { TRANSITIONS } from "./transitions.mjs";

test("next skips drafts, open dependencies, overlaps and other people's tasks", () => {
  const tasks = [task(1, { status: "active", owner: "c" }), task(2, { status: "draft" }),
    task(3, { dependsOn: ["T-001"] }), task(4, { paths: ["src/1/a/**"] }),
    task(5, { owner: "b", reviewer: "c" }), task(6, { owner: null }), task(7)];
  assert.deepEqual(planFor("a", tasks, team).next.map((t) => t.id), ["T-007", "T-006"]);
});
test("a member in onboarding gets nothing", () => {
  const open = task(1, { owner: null });
  assert.deepEqual(planFor("n", [open], team).next, []);
  assert.throws(() => TRANSITIONS.take(open, "n", [open], team), /בחפיפה/);
});
test("status moves", () => {
  const open = task(1, { owner: null });
  const taken = TRANSITIONS.take(open, "a", [open], team);
  assert.deepEqual([taken.owner, taken.status], ["a", "active"]);
  assert.equal(TRANSITIONS.submit(taken, "a").status, "review");
  assert.equal(TRANSITIONS.release(taken, "a").status, "ready");
  assert.throws(() => TRANSITIONS.submit(taken, "c"));
  assert.throws(() => TRANSITIONS.done(open));
});
