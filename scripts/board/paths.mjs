const isTree = (p) => p.endsWith("/**");
const root = (p) => (isTree(p) ? p.slice(0, -2) : p);

/** True for an exact file or `folder/**`, relative to the repository. */
export const isValidPath = (p) =>
  typeof p === "string" && !p.startsWith("/") && !p.includes("\\") && !root(p).includes("*") &&
  !p.split("/").some((s) => s === "" || s === "." || s === "..");

/** True when a scope contains a file. Case-insensitive, because Windows is. */
export function covers(scope, file) {
  const [s, f] = [scope.toLowerCase(), file.toLowerCase()];
  return isTree(s) ? f.startsWith(root(s)) : s === f;
}

/** True when two scopes share at least one possible file. */
export const pathsOverlap = (a, b) => covers(a, root(b)) || covers(b, root(a));

/** True when two tasks could edit the same file. */
export const tasksOverlap = (a, b) => a.paths.some((p) => b.paths.some((q) => pathsOverlap(p, q)));
