import mongoose from "mongoose";
import { Team, TeamModel } from "../models/team";
import { UserModel } from "../models/user";
import { ShiftModel } from "../models/shift";
import { SlotModel } from "../models/slot";
import { SlotTaskModel } from "../models/slotTask";

export const createTeam = async (
  teamDto: Team,
  userAuth: Express.User | undefined
) => {
  if (Object.keys(teamDto).length === 0) {
    return { code: 400, msg: "Invalid request, missing team" };
  }
  if (typeof userAuth == "undefined") {
    return { code: 400, msg: "Invalid request, missing userAuth" };
  } else if (userAuth.role == "admin") {
    try {
      const sameName = await TeamModel.find({ name: teamDto.name });
      if (sameName.length !== 0) {
        return { code: 400, msg: "the name is taken!" };
      }
    } catch (error) {
      return { code: 500, msg: error };
    }
    try {
      if ("_id" in teamDto) {
        delete teamDto._id;
      }
      const team = new TeamModel(teamDto);

      return { team: (await team.save()).toJSON(), code: 200 };
    } catch (error) {
      return { code: 500, msg: error };
    }
  } else return { code: 403, msg: "Forbidden" };
};

export const getMyTeams = async (userAuth: Express.User | undefined) => {
  try {
    if (typeof userAuth == "undefined") {
      return { code: 400, msg: "Invalid request" };
    } else if (userAuth.role == "admin") {
      return {
        teams: (await TeamModel.find({}).populate("members")).map((team) =>
          team.toJSON()
        ),
        code: 200,
      };
    } else {
      return {
        teams: await TeamModel.find({
          _id: { $in: userAuth.teamViewPermissions },
          // section: userAuth.section,
        }).populate("members"),
        code: 200,
      };
    }
  } catch (err) {
    return { code: 500, msg: err };
  }
};

export const updateTeam = async (
  teamId: mongoose.Types.ObjectId,
  teamDto: Partial<Team>,
  userAuth: Express.User | undefined
) => {
  if (teamDto === undefined) {
    return { code: 400, msg: "Invalid request, missing teamDto" };
  }
  if (Object.keys(teamDto).length === 0) {
    return { code: 400, msg: "Invalid request, missing teamDto" };
  }
  if (typeof userAuth == "undefined") {
    return { code: 400, msg: "Invalid request, missing userAuth" };
  }
  if (teamId == undefined || teamId == null) {
    return { code: 400, msg: "Invalid request, missing teamId" };
  }

  const teamToUpdate = await TeamModel.findById(teamId);
  if (!teamToUpdate) {
    return { code: 401, msg: "Team not found" };
  } else if (
    userAuth.role == "admin" ||
    ((userAuth.role === "departmentLead" ||
      userAuth.role === "departmentHead" ||
      userAuth.role === "teamLead") &&
      userAuth.teamViewPermissions.includes(teamId))
  ) {
    try {
      return {
        team: await TeamModel.updateOne({ _id: teamId }, teamDto, {
          new: true,
          runValidators: true,
        }),
        code: 200,
      };
    } catch (err) {
      return { code: 500, msg: err };
    }
  } else return { code: 403, msg: "Forbidden" };
};

export const deleteTeam = async (
  teamId: string,
  userAuth: Express.User | undefined
) => {
  if (typeof userAuth === "undefined") {
    return { code: 400, msg: "Invalid request, missing userAuth" };
  }
  if (teamId === "") {
    return { code: 400, msg: "Invalid request, missing userId" };
  }
  const teamToDelete = await TeamModel.findById(teamId);
  if (!teamToDelete) {
    return { code: 401, msg: "User not found" };
  }
  if (userAuth.role == "admin") {
    try {
      let teamDto = await TeamModel.findOneAndDelete({ _id: teamId });
      teamDto?.members.map(async (userId: mongoose.Types.ObjectId) => {
        await UserModel.deleteOne({ _id: userId });
      });

      // to check why we need the delete many
      await UserModel.deleteMany({
        role: "teamLead",
        teamViewPermissions: {
          $elemMatch: {
            teamId: teamId,
          },
        },
      });

      await ShiftModel.updateMany(
        { team: teamId },
        { $pull: { team: teamId } }
      );

      const emptyShiftsIds = await ShiftModel.find(
        { team: { $size: 0 } },
        { _id: 1 }
      );

      const shiftIds = emptyShiftsIds.map((shift) => shift._id);

      await ShiftModel.deleteMany({ _id: { $in: shiftIds } });

      const slotToDelete = await SlotModel.find({ shift: { $in: shiftIds } });

      const slotIds = slotToDelete.map((slot) => slot._id);

      await SlotModel.deleteMany({ _id: { $in: slotIds } });

      const slotTaskToDelete = await SlotTaskModel.find({
        slotId: { $in: slotIds },
      });

      const slotTaskIds = slotTaskToDelete.map((slotTask) => slotTask._id);

      await SlotTaskModel.deleteMany({ _id: { $in: slotTaskIds } });

      return { code: 200, msg: "Delete succeed" };
    } catch (err) {
      return { code: 500, msg: err };
    }
  } else return { code: 403, msg: "Forbidden" };
};
