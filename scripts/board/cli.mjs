// Entry point: parses arguments, runs one command, prints its result.
import { parseArgs } from "node:util";
import { board, check, setup, today, transition } from "./commands.mjs";

const COMMANDS = {
  setup, today, board, check,
  take: transition("take"), submit: transition("submit"), release: transition("release"), done: transition("done"),
};

try {
  const text = { type: "string" };
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { as: text, task: text, branch: text, target: text },
  });
  const [name] = positionals;
  if (!Object.hasOwn(COMMANDS, name ?? "")) throw new Error(`אפשרויות: ${Object.keys(COMMANDS).join(", ")}`);
  console.log(COMMANDS[name](values));
} catch (e) {
  console.error(`✗ ${e.stderr || e.message}`);
  process.exitCode = 1;
}
