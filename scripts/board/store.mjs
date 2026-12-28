import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const TASKS = "tasks";
const readJson = (file) => JSON.parse(readFileSync(file, "utf8"));

/** Team roles, from the checked-out branch. */
export const loadTeam = () => readJson("team.json");

/** Repository-relative path of a task file. */
export const taskFile = (id) => `${TASKS}/${id}.json`;

/** Every task on the board, ordered by id. */
export function loadTasks(boardDir) {
  const names = readdirSync(path.join(boardDir, TASKS)).filter((f) => f.endsWith(".json")).sort();
  return names.map((name) => {
    const task = readJson(path.join(boardDir, TASKS, name));
    if (`${task.id}.json` !== name) throw new Error(`${name}: שם הקובץ לא תואם למזהה ${task.id}`);
    return task;
  });
}

/** Write one task back to the board copy. */
export const saveTask = (boardDir, task) =>
  writeFileSync(path.join(boardDir, taskFile(task.id)), `${JSON.stringify(task, null, 2)}\n`);
