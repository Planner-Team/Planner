import assert from "node:assert/strict";
import { test } from "node:test";
import { mergedTaskBranch } from "./merged-pr.mjs";

const event = (merged, base) => ({ pull_request: { merged, base: { ref: base }, head: { ref: "feature/t-001-x" } } });

test("done needs a PR merged into dev or main", () => {
  assert.equal(mergedTaskBranch(event(true, "dev")), "feature/t-001-x");
  for (const e of [null, {}, event(false, "dev"), event(true, "feature/t-002-y")])
    assert.throws(() => mergedTaskBranch(e), /רק ב-GitHub/);
});
