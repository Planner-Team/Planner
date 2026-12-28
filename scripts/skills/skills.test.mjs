import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { installAll } from "./install.mjs";
import { teamPlugins } from "./plugins.mjs";

const read = (file) => readFileSync(new URL(`../../${file}`, import.meta.url), "utf8");
const settings = (repo, id) => ({
  extraKnownMarketplaces: { shop: { source: { source: "github", repo } } },
  enabledPlugins: { [id]: true, "off@shop": false },
});

test("the repository settings are valid, and CLAUDE.md routes to every plugin", () => {
  const { plugins } = teamPlugins(JSON.parse(read(".claude/settings.json")));
  assert.ok(plugins.length);
  for (const id of plugins) assert.ok(read("CLAUDE.md").includes(id.split("@")[0]), id);
});
test("only enabled plugins with plain names from a declared marketplace pass", () => {
  assert.deepEqual(teamPlugins(settings("a/b", "x@shop")).plugins, ["x@shop"]);
  for (const [repo, id] of [["a/b", "x@other"], ["a/b", "x;ls@shop"], ["a/b&ls", "x@shop"], ["--x/b c", "x@shop"]])
    assert.throws(() => teamPlugins(settings(repo, id)));
});
test("one failure does not stop the others, and is reported", () => {
  const calls = [];
  const run = (...args) => (calls.push(args.join(" ")), { ok: !args.includes("x@shop"), output: "boom" });
  const team = { marketplaces: [{ name: "shop", repo: "a/b" }], plugins: ["x@shop", "y@shop"] };
  assert.deepEqual(installAll(team, run), ["x@shop: boom"]);
  assert.equal(calls.at(-1), "install y@shop --scope project");
});
test("a computer without Claude Code gets a clear message", () => {
  assert.throws(() => installAll({ marketplaces: [], plugins: [] }, () => ({ ok: false })), /claude לא נמצאה/);
});
