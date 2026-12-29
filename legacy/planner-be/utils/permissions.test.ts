import assert from "node:assert/strict";
import test from "node:test";
// Run: node --experimental-strip-types --test legacy/planner-be/utils/permissions.test.ts
// @ts-ignore the extension is required when Node runs this file directly
import * as rules from "./permissions.ts";

const lead = { role: "teamLead", section: "north", teamViewPermissions: ["a"] };
const worker = { role: "readonly", section: "north", teamViewPermissions: ["a"] };
const admin = { role: "admin", teamViewPermissions: [] };

test("a lead manages only their own teams", () => {
  assert.equal(rules.managesTeams(lead, ["a"]), true);
  assert.equal(rules.managesTeams(lead, [{ _id: "a" }]), true);
  assert.equal(rules.managesTeams(lead, ["b"]), false);
  assert.equal(rules.managesTeams(worker, ["a"]), false);
  assert.equal(rules.managesTeams(admin, ["b"]), true);
});

test("missing data never grants access", () => {
  assert.equal(rules.managesTeams(undefined, ["a"]), false);
  assert.equal(rules.managesTeams(lead, undefined), false);
  assert.equal(rules.ownsEveryTeam(lead, []), false);
  assert.equal(rules.canAssignToShift(lead, null), false);
  assert.equal(rules.canManageRole(undefined, "readonly"), false);
});

test("a shift moves only between teams the lead owns", () => {
  assert.equal(rules.canEditTeamRecord(lead, ["a"], ["a"]), true);
  assert.equal(rules.canEditTeamRecord(lead, ["a", "b"], ["a", "b"]), true);
  assert.equal(rules.canEditTeamRecord(lead, ["a"], ["a", "b"]), false);
  assert.equal(rules.canEditTeamRecord(lead, ["b"], ["a"]), false);
});

test("a member assigns chores only where their team allows it", () => {
  const chore = (team: object) => ({ type: "chore", team: [team] });
  const open = { _id: "a", permitTaskAssign: true };
  assert.equal(rules.canAssignToShift(worker, chore(open)), true);
  assert.equal(rules.canAssignToShift(worker, chore({ _id: "a" })), false);
  assert.equal(rules.canAssignToShift(worker, chore({ ...open, _id: "b" })), false);
  assert.equal(rules.canAssignToShift(worker, { type: "shift", team: [open] }), false);
});

test("section duties are open to managers of that section", () => {
  const duty = { type: "shift", team: ["b"], issection: true, section: "north" };
  assert.equal(rules.canAssignToShift(lead, duty), true);
  assert.equal(rules.canAssignToShift(worker, duty), false);
  assert.equal(rules.canAssignToShift(lead, { ...duty, section: "south" }), false);
});

test("a manager never handles a role above their own", () => {
  assert.equal(rules.canManageRole(lead, "teamLead"), true);
  assert.equal(rules.canManageRole(lead, "departmentLead"), false);
  assert.equal(rules.canManageRole({ role: "departmentHead" }, "admin"), false);
  assert.equal(rules.canManageRole(admin, "admin"), true);
});
