import { readFileSync } from "node:fs";

const TARGETS = ["dev", "main"];
const REFUSAL = "done רץ רק ב-GitHub, אחרי מיזוג PR ל-dev או ל-main";

/** The GitHub event that started this run, or null outside GitHub Actions. */
function readEvent(file = process.env.GITHUB_EVENT_PATH) {
  return file ? JSON.parse(readFileSync(file, "utf8")) : null;
}

/** Branch of the PR that was just merged. Throws when there is no such PR. */
export function mergedTaskBranch(event = readEvent()) {
  const pr = event?.pull_request;
  if (!pr?.merged || !TARGETS.includes(pr.base?.ref)) throw new Error(REFUSAL);
  return pr.head.ref;
}
