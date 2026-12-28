import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";

const SOURCE = fileURLToPath(new URL("../../", import.meta.url));
const TASK = "tasks/T-001.json";
const root = mkdtempSync(path.join(tmpdir(), "planner-hook-"));
const [origin, main, board] = ["origin", "main", "board"].map((d) => path.join(root, d));

// Git sets GIT_* variables when tests run from a hook. They would point at the real repository.
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_")));
const git = (cwd, ...args) => execFileSync("git", args, { cwd, env, encoding: "utf8", stdio: "pipe" });
const push = (extra = {}, ...flags) =>
  spawnSync("git", ["push", ...flags, "origin", "HEAD:board"], { cwd: board, env: { ...env, ...extra }, encoding: "utf8" });

/** Copy a file or a folder. Node's recursive cpSync crashed on a Windows computer with Hebrew letters in the path. */
function copy(from, to) {
  if (!statSync(from).isDirectory()) return copyFileSync(from, to);
  mkdirSync(to, { recursive: true });
  for (const name of readdirSync(from)) copy(path.join(from, name), path.join(to, name));
}

/** Write one file in the board folder and commit it. */
function commit(file, text) {
  mkdirSync(path.dirname(path.join(board, file)), { recursive: true });
  writeFileSync(path.join(board, file), text);
  git(board, "add", file);
  git(board, "commit", "-qm", file);
}

/** A main checkout after `setup`, and next to it a board folder that has no hooks of its own. */
function createRepositories() {
  git(root, "init", "-q", "--bare", origin);
  git(root, "init", "-q", "-b", "dev", main);
  for (const [key, value] of [["user.name", "t"], ["user.email", "t@example.com"], ["commit.gpgsign", "false"]])
    git(main, "config", key, value);
  git(main, "remote", "add", "origin", origin);
  for (const item of [".githooks", "scripts", "team.json", "package.json"])
    copy(path.join(SOURCE, item), path.join(main, item));
  execFileSync(process.execPath, ["scripts/board/cli.mjs", "setup", "--as", "daniel"], { cwd: main, env });
  git(main, "worktree", "add", "-q", "--orphan", "-b", "board", board);
  commit(TASK, "{}");
  git(board, "push", "-q", "--no-verify", "origin", "HEAD:board");
}

createRepositories();
after(() => rmSync(root, { recursive: true, force: true }));

test("a hand edit of the list is pushed, with a reminder to coordinate", () => {
  commit(TASK, '{"a":1}');
  const { status, stderr } = push();
  assert.equal(status, 0, stderr);
  assert.match(stderr, /מתואם מול שלום, חיים או יצחק/);
});
test("the board commands stay quiet", () => {
  commit(TASK, '{"a":2}');
  const { status, stderr } = push({ PLANNER_BOARD_COMMAND: "1" });
  assert.equal(status, 0, stderr);
  assert.doesNotMatch(stderr, /מתואם/);
});
test("history rewrites and other files are stopped from the board folder", () => {
  git(board, "commit", "-q", "--amend", "-m", "rewritten");
  assert.match(push({}, "--force").stderr, /הלוח התעדכן/);
  git(board, "reset", "-q", "--soft", "origin/board");
  commit("notes.md", "x");
  const { status, stderr } = push();
  assert.equal(status, 1);
  assert.match(stderr, /רק קובצי משימות/);
});
test("the hook keeps LF line endings, also where git converts to CRLF", () => {
  git(main, "config", "core.autocrlf", "true");
  git(main, "add", ".githooks");
  git(main, "commit", "-qm", "hooks");
  rmSync(path.join(main, ".githooks/pre-push"));
  git(main, "checkout", "--", ".githooks/pre-push");
  assert.doesNotMatch(readFileSync(path.join(main, ".githooks/pre-push"), "utf8"), /\r/);
});
