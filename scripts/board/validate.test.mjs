import assert from "node:assert/strict";
import { test } from "node:test";
import { task, team } from "./fixtures.mjs";
import { isValidPath, pathsOverlap } from "./paths.mjs";
import { boardErrors } from "./validate.mjs";

const fails = (tasks, text) => {
  const errors = boardErrors(tasks, team);
  assert.ok(errors.some((e) => e.includes(text)), errors.join("\n") || "no errors");
};

test("paths", () => {
  assert.ok(pathsOverlap("src/**", "src/x/**") && pathsOverlap("src/x/a.ts", "src/X/**"));
  assert.ok(!pathsOverlap("src/shift/**", "src/shifts/**"));
  assert.ok(isValidPath("src/x/**"));
  for (const p of ["/src", "../x", "src/*.ts", "**", "src//x"]) assert.ok(!isValidPath(p), p);
});
test("a valid board has no errors", () => assert.deepEqual(boardErrors([task(1), task(2)], team), []));
test("broken boards are refused", () => {
  fails([task(1, { status: "review" }), task(2, { owner: "c", status: "active", paths: ["src/1/x.ts"] })], "חפיפה");
  fails([task(1, { status: "active" }), task(2, { status: "active" })], "משימות פעילות");
  fails([task(1), task(2, { status: "active", dependsOn: ["T-001"] })], "לפני");
  fails([task(1, { dependsOn: ["T-002"] }), task(2, { dependsOn: ["T-001"] })], "מעגלית");
  fails([task(1), task(1)], "כפול");
  fails([task(1, { owner: "p" })], "docs/");
  fails([task(1, { paths: undefined })], "paths");
});
test("a member in onboarding cannot own or review", () => {
  fails([task(1, { owner: "n" })], "בחפיפה");
  fails([task(1, { reviewer: "n" })], "בחפיפה");
});
