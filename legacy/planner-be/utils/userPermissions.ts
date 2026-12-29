import {
  Actor,
  canManageRole,
  isAdmin,
  managesTeams,
  ownsEveryTeam,
  sharesTeam,
  toId,
} from "./permissions";

/** Teams a user record is linked to, including teams where it is archived. */
const linkedTeams = (user: any): any[] => [
  ...(user.teamViewPermissions ?? []),
  ...(user.archive ?? []).map((arch: any) => arch.team),
];

/** Teams that a request wants to link a user to. */
const requestedTeams = (userDto: any): any[] => [
  ...linkedTeams(userDto),
  ...(userDto.activeDates ?? []).map((active: any) => active.team),
];

/** True when the actor may create this user, with this role, in these teams. */
export const canCreateUser = (actor: Actor | undefined, userDto: any) =>
  isAdmin(actor) ||
  (canManageRole(actor, userDto.role) &&
    ownsEveryTeam(actor, requestedTeams(userDto)));

/**
 * The reason this update is not allowed, or null when it is.
 * Everything is checked against the stored user, not against the request.
 */
export const userUpdateError = (
  actor: Actor | undefined,
  storedUser: any,
  userDto: any,
  currentTeam: string
): string | null => {
  if (isAdmin(actor)) return null;
  const teams = linkedTeams(storedUser);
  const isInCurrentTeam = teams.some((team) => toId(team) === currentTeam);
  if (
    !managesTeams(actor, [currentTeam]) ||
    !isInCurrentTeam ||
    !canManageRole(actor, storedUser.role)
  )
    return "Forbidden";
  if (userDto.role !== undefined && userDto.role !== storedUser.role)
    return "רק אדמין יכול לשנות תפקיד של משתמש";
  // The username is the login identity, so changing it hands over the account
  if (
    userDto.username !== undefined &&
    userDto.username !== storedUser.username &&
    !ownsEveryTeam(actor, teams)
  )
    return "רק אדמין יכול לשנות שם משתמש של מי ששייך גם לצוות אחר";
  return null;
};

/** Stored entries of other teams stay as they are. Only the actor's teams change. */
const mergeByTeam = (actor: Actor | undefined, stored: any[], requested: any[]) => [
  ...stored.filter((entry) => !sharesTeam(actor, [entry.team])),
  ...requested.filter((entry) => sharesTeam(actor, [entry.team])),
];

/** The update a non-admin may save: links to teams they do not own are kept. */
export const limitUserUpdate = <T>(
  actor: Actor | undefined,
  storedUser: any,
  userDto: T
): T => {
  if (isAdmin(actor)) return userDto;
  const dto: any = userDto;
  return {
    ...dto,
    teamViewPermissions: (dto.teamViewPermissions ?? []).filter((team: any) =>
      sharesTeam(actor, [team])
    ),
    archive: mergeByTeam(actor, storedUser.archive ?? [], dto.archive ?? []),
    activeDates: mergeByTeam(
      actor,
      storedUser.activeDates ?? [],
      dto.activeDates ?? []
    ),
  };
};
