/** Shared test data. */
export const team = {
  maxActivePerPerson: 1,
  members: { a: { name: "a" }, b: { name: "b" }, c: { name: "c" },
    p: { name: "p", docsOnly: true }, n: { name: "n", onboarding: true } },
};

/** A valid ready task in its own folder. */
export const task = (n, overrides = {}) => ({ id: `T-00${n}`, owner: "a", reviewer: "b", status: "ready",
  dependsOn: [], paths: [`src/${n}/**`], acceptance: ["ok"], ...overrides });
