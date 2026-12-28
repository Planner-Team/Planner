import { spawnSync } from "node:child_process";

/** Run one `claude plugin` command. On Windows an npm install of Claude is a .cmd file, which needs a shell. */
export function claudePlugin(...args) {
  const { status, stdout, stderr } =
    spawnSync("claude", ["plugin", ...args], { encoding: "utf8", shell: process.platform === "win32" });
  return { ok: status === 0, output: `${stdout ?? ""}${stderr ?? ""}`.trim() };
}
