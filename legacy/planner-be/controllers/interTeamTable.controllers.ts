import mongoose, { ObjectId } from "mongoose";
import { IInterTeamTable, InterTeamTableModel } from "../models/interTeamTable";
import { TeamModel } from "../models/team";
import { canEditTeamRecord, isAdmin, ownsEveryTeam } from "../utils/permissions";

/** Inter-team tables are managed above the level of a single team. */
const isTableManager = (user: Express.User) =>
  isAdmin(user) ||
  user.role === "departmentLead" ||
  user.role === "departmentHead";

/** Teams join a table only through someone who manages them, because it opens their schedule. */
const canEditTable = (
  user: Express.User,
  storedTeams: mongoose.Types.ObjectId[],
  nextTeams?: mongoose.Types.ObjectId[]
) => isTableManager(user) && canEditTeamRecord(user, storedTeams, nextTeams);

export const createTable = async (
  tableDto: IInterTeamTable,
  userAuth: Express.User | undefined
) => {
  try {
    if (Object.keys(tableDto).length === 0) {
      return { code: 400, msg: "Invalid request, missing table" };
    }
    if (typeof userAuth == "undefined") {
      return { code: 400, msg: "Invalid request, missing userAuth" };
    } else if (
      isAdmin(userAuth) ||
      (isTableManager(userAuth) && ownsEveryTeam(userAuth, tableDto.teams))
    ) {
      const table = new InterTeamTableModel(tableDto);
      const savedTable = await table.save();

      for (const teamId of tableDto.teams) {
        await TeamModel.findByIdAndUpdate(teamId, {
          $push: { tables: savedTable._id },
        });
      }

      return { code: 200, table: savedTable.toJSON() };
    } else return { code: 403, msg: "Forbidden" };
  } catch (err) {
    return { code: 500, msg: err };
  }
};
export const updateTable = async (
  tableId: string,
  tableDto: IInterTeamTable,
  userAuth: Express.User | undefined
) => {
  try {
    if (Object.keys(tableDto).length === 0) {
      return { code: 400, msg: "Invalid request, missing table" };
    }
    if (typeof userAuth == "undefined") {
      return { code: 400, msg: "Invalid request, missing userAuth" };
    } else if (isTableManager(userAuth)) {
      const table = await InterTeamTableModel.findById(tableId);
      if (!table) {
        return { code: 404, msg: "Table not found" };
      }
      if (!canEditTable(userAuth, table.teams, tableDto.teams)) {
        return { code: 403, msg: "Forbidden" };
      }

      if (tableDto.teams) {
        await TeamModel.updateMany(
          { _id: { $in: table.teams } },
          { $pull: { tables: table._id } }
        );
        for (const teamId of tableDto.teams) {
          await TeamModel.findByIdAndUpdate(teamId, {
            $push: { tables: table._id },
          });
        }
      }

      table.set(tableDto);
      const savedTable = await table.save();

      return { code: 200, updateTable: savedTable.toJSON() };
    } else return { code: 403, msg: "Forbidden" };
  } catch (err) {
    return { code: 500, msg: err };
  }
};

export const deleteTable = async (
  tableId: string,
  userAuth: Express.User | undefined
) => {
  try {
    if (typeof tableId !== "string" || tableId.length === 0) {
      return { code: 400, msg: "Invalid request, missing tableId" };
    }
    if (typeof userAuth == "undefined") {
      return { code: 400, msg: "Invalid request, missing userAuth" };
    } else if (isTableManager(userAuth)) {
      const table = await InterTeamTableModel.findById(tableId);

      if (!table) {
        return { code: 404, msg: "Table not found" };
      }
      if (!canEditTable(userAuth, table.teams)) {
        return { code: 403, msg: "Forbidden" };
      }
      await table.deleteOne();

      // Remove table reference from teams
      for (const teamId of table.teams) {
        await TeamModel.findByIdAndUpdate(teamId, {
          $pull: { tables: tableId },
        });
      }

      return { code: 200, msg: "Table deleted successfully" };
    } else return { code: 403, msg: "Forbidden" };
  } catch (err) {
    return { code: 500, msg: err };
  }
};

export const getAllTables = async (
  userAuth: Express.User | undefined,
  isBlock: string
) => {
  try {
    if (typeof userAuth == "undefined") {
      return { code: 400, msg: "Invalid request, missing userAuth" };
    } else if (
      userAuth.role == "admin" ||
      userAuth.role === "departmentLead" ||
      userAuth.role === "teamLead" ||
      userAuth.role === "departmentHead"
    ) {
      const condition =
        userAuth.role === "admin"
          ? { isBlock: isBlock }
          : { teams: { $in: userAuth.teamViewPermissions }, isBlock: isBlock };

      const tables = await InterTeamTableModel.find(condition).populate([
        { path: "groups.shifts", model: "Shift" },
        {
          path: "groups.shifts",
          model: "Shift",
          populate: {
            path: "team",
            model: "Team",
            populate: { path: "members", model: "User" },
          },
        },
      ]);

      return {
        code: 200,
        msg: "Tables retrieved successfully",
        allTables: tables,
      };
    } else return { code: 403, msg: "Forbidden" };
  } catch (error: any) {
    console.error(error);
    return { code: 500, msg: "Error retrieving tables" };
  }
};
