const PLUGIN_ID = /^[a-z0-9][a-z0-9-]*@[a-z0-9][a-z0-9-]*$/;
const REPO = /^[\w-][\w.-]*\/[\w-][\w.-]*$/;

/** Marketplaces and plugins the team shares, read from the repository's Claude settings. */
export function teamPlugins(settings) {
  const marketplaces = Object.entries(settings.extraKnownMarketplaces ?? {})
    .map(([name, { source }]) => ({ name, repo: source.repo }));
  const plugins = Object.entries(settings.enabledPlugins ?? {}).filter(([, on]) => on).map(([id]) => id);
  assertValid(marketplaces, plugins);
  return { marketplaces, plugins };
}

/** Names go to a command line, so only plain names from a declared marketplace are allowed. */
function assertValid(marketplaces, plugins) {
  const known = new Set(marketplaces.map((m) => m.name));
  for (const { name, repo } of marketplaces)
    if (!REPO.test(repo ?? "")) throw new Error(`מקור לא תקין: ${name}`);
  for (const id of plugins)
    if (!PLUGIN_ID.test(id) || !known.has(id.split("@")[1])) throw new Error(`תוסף לא תקין: ${id}`);
}
