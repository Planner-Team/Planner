const NO_CLAUDE = "הפקודה claude לא נמצאה. התקינו את Claude Code והריצו npm run skills";

/** Install every team plugin. Safe to run again: what is already installed stays. Returns the failures. */
export function installAll({ marketplaces, plugins }, run) {
  if (!run("--help").ok) throw new Error(NO_CLAUDE);
  const steps = [
    ...marketplaces.map(({ name, repo }) => [name, ["marketplace", "add", repo]]),
    ...plugins.map((id) => [id, ["install", id, "--scope", "project"]]),
  ];
  return steps
    .map(([name, args]) => ({ name, ...run(...args) }))
    .filter(({ ok }) => !ok)
    .map(({ name, output }) => `${name}: ${output}`);
}
