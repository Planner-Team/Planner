import { InterTeamTableModel } from "../models/interTeamTable";
import { isManager, toId } from "../utils/permissions";

/**
 * Teams whose schedule this user may see: their own teams and, for managers,
 * the teams that share an inter-team table with them.
 */
export const getVisibleTeamIds = async (
  user: Express.User
): Promise<Set<string>> => {
  const own = (user.teamViewPermissions ?? []).map(toId);
  if (!isManager(user) || own.length === 0) return new Set(own);
  const tables = await InterTeamTableModel.find(
    { teams: { $in: own } },
    { teams: 1 }
  ).lean();
  return new Set([...own, ...tables.flatMap((table) => table.teams.map(toId))]);
};
