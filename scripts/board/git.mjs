import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

export const BOARD = "board";
const REMOTE_BOARD = `refs/remotes/origin/${BOARD}`;

/** Run git and return its output. */
export const git = (args, cwd, env = process.env) =>
  execFileSync("git", args, { cwd, env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

/** Read a git setting, or undefined when it is not set. */
export function gitConfig(key) {
  try { return git(["config", key]).trim(); } catch { return undefined; }
}

/** Hooks folder of the main checkout, as a full path, so it also works from the board folder and other worktrees. */
export const hooksDir = () =>
  path.join(path.dirname(git(["rev-parse", "--path-format=absolute", "--git-common-dir"]).trim()), ".githooks");

/** Files this branch changed since it left `base`. */
export const changedFiles = (base) =>
  git(["diff", "--name-only", "--no-renames", "-z", `${base}...HEAD`]).split("\0").filter(Boolean);

/** Run `fn` on a clean copy of the latest board. The developer's own files are never touched. */
export function withBoard(fn) {
  git(["fetch", "-q", "origin", `+refs/heads/${BOARD}:${REMOTE_BOARD}`]);
  const parent = mkdtempSync(path.join(tmpdir(), "planner-"));
  const dir = path.join(parent, BOARD);
  git(["worktree", "add", "-q", "--detach", dir, REMOTE_BOARD]);
  try { return fn(dir); } finally {
    git(["worktree", "remove", "--force", dir]);
    rmSync(parent, { recursive: true, force: true });
  }
}

/** Commit one file and push the board. False when someone else pushed first. */
export function pushBoard(dir, file, message) {
  git(["add", file], dir);
  git(["commit", "-q", "-m", message], dir);
  try {
    git(["push", "-q", "origin", `HEAD:refs/heads/${BOARD}`], dir, { ...process.env, PLANNER_BOARD_COMMAND: "1" });
    return true;
  } catch (e) {
    if (/fetch first|non-fast-forward|cannot lock ref|failed to update ref/.test(e.stderr)) return false;
    throw e;
  }
}
