/**
 * Authorization rules shared by all controllers. Pure functions, no database access.
 * `actor` is always the user that `verify` loaded from the database, and the
 * teams passed in must come from the stored record, never from the request body.
 */

/** The parts of a user record that the rules read. */
export interface Actor {
  _id?: unknown;
  role?: string;
  section?: string;
  teamViewPermissions?: unknown[];
}

/** The parts of a shift that the rules read. `team` may be ids or populated teams. */
export interface ShiftScope {
  type?: string;
  team?: any[];
  section?: string;
  issection?: boolean;
}

const MANAGER_ROLES = ["teamLead", "departmentLead", "departmentHead"];

/** Roles each manager may create, edit or archive. An admin may handle every role. */
const MANAGEABLE_ROLES: Record<string, string[]> = {
  teamLead: ["readonly", "teamLead"],
  departmentLead: ["readonly", "teamLead", "taskAssigner", "readonlyLead", "departmentLead"],
  departmentHead: [
    "readonly",
    "teamLead",
    "taskAssigner",
    "readonlyLead",
    "departmentLead",
    "departmentHead",
  ],
};

/** The id of an ObjectId, a string or a populated document, as a string. */
export const toId = (value: any): string =>
  (value?._id ?? value ?? "").toString();

export const isAdmin = (actor?: Actor) => actor?.role === "admin";

/** True for a team or department manager, and for an admin. */
export const isManager = (actor?: Actor) =>
  isAdmin(actor) || MANAGER_ROLES.includes(actor?.role ?? "");

/** True when the actor belongs to at least one of the teams. */
export const sharesTeam = (actor: Actor | undefined, teams: any[] = []) => {
  const own = (actor?.teamViewPermissions ?? []).map(toId);
  return teams.some((team) => own.includes(toId(team)));
};

/** True when there is at least one team and the actor belongs to all of them. */
export const ownsEveryTeam = (actor: Actor | undefined, teams: any[] = []) =>
  teams.length > 0 && teams.every((team) => sharesTeam(actor, [team]));

/** True when the actor may see data that belongs to these teams. */
export const canViewTeams = (actor: Actor | undefined, teams: any[] = []) =>
  isAdmin(actor) || sharesTeam(actor, teams);

/** True when the actor manages at least one of the teams. */
export const managesTeams = (actor: Actor | undefined, teams: any[] = []) =>
  isAdmin(actor) || (isManager(actor) && sharesTeam(actor, teams));

/** True for a duty that is shared by the actor's whole section. */
export const isOwnSectionShift = (
  actor: Actor | undefined,
  shift?: ShiftScope | null
) =>
  Boolean(shift?.issection && shift.section && shift.section === actor?.section);

/** True when the actor may assign people to this shift, or remove them from it. */
export const canAssignToShift = (
  actor: Actor | undefined,
  shift?: ShiftScope | null
): boolean => {
  if (isAdmin(actor)) return true;
  if (!shift) return false;
  if (managesTeams(actor, shift.team)) return true;
  if (isManager(actor) && isOwnSectionShift(actor, shift)) return true;
  if (shift.type !== "chore") return false;
  if (actor?.role === "taskAssigner") return sharesTeam(actor, shift.team);
  // A regular member assigns chores only in a team that allows it
  return (
    actor?.role === "readonly" &&
    (shift.team ?? []).some(
      (team) => team?.permitTaskAssign === true && sharesTeam(actor, [team])
    )
  );
};

/** True when the actor may change a record of these teams, and move it only to allowed teams. */
export const canEditTeamRecord = (
  actor: Actor | undefined,
  storedTeams: any[],
  nextTeams?: any[]
): boolean => {
  if (isAdmin(actor)) return true;
  if (!managesTeams(actor, storedTeams)) return false;
  const stored = storedTeams.map(toId);
  return (nextTeams ?? []).every(
    (team) => stored.includes(toId(team)) || sharesTeam(actor, [team])
  );
};

/** True when the actor may create or edit a user that holds this role. */
export const canManageRole = (actor: Actor | undefined, role?: string) =>
  isAdmin(actor) ||
  (MANAGEABLE_ROLES[actor?.role ?? ""] ?? []).includes(role ?? "");
