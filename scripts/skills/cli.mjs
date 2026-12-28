// Entry point of `npm run skills`: gives this computer the skills listed in .claude/settings.json.
import { readFileSync } from "node:fs";
import { claudePlugin } from "./claude.mjs";
import { installAll } from "./install.mjs";
import { teamPlugins } from "./plugins.mjs";

const SETTINGS = new URL("../../.claude/settings.json", import.meta.url);

try {
  const team = teamPlugins(JSON.parse(readFileSync(SETTINGS, "utf8")));
  console.log("מתקין את הסקילים של הצוות. זה לוקח כדקה...");
  const failures = installAll(team, claudePlugin);
  if (failures.length) throw new Error(`לא הותקנו:\n${failures.join("\n")}\nנסו שוב: npm run skills`);
  console.log(`✓ ${team.plugins.length} תוספים מוכנים. פתחו סשן חדש של Claude Code`);
} catch (e) {
  console.error(`✗ ${e.message}`);
  process.exitCode = 1;
}
