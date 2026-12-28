import mongoose, { PipelineStage } from "mongoose";
import { Department, DepartmentModel } from "../models/departments";
import { SlotModel } from "../models/slot";

export const createDepartment = async (
  departmentDto: Department,
  userAuth: Express.User | undefined
) => {
  if (Object.keys(departmentDto).length === 0) {
    return { code: 400, msg: "Invalid request, missing department" };
  } else if (typeof userAuth == "undefined") {
    return { code: 400, msg: "Invalid request, missing userAuth" };
  } else if (userAuth.role == "admin") {
    try {
      const department = new DepartmentModel(departmentDto);
      await department.save();
      return { code: 201, msg: "מחלקה התווספה בהצלחה" };
    } catch (err) {
      console.log(err);
      return { code: 500, msg: err };
    }
  } else {
    return { code: 403, msg: "Forbidden" };
  }
};

export const getAllDepartments = async (userAuth: Express.User | undefined) => {
  if (typeof userAuth === "undefined") {
    return { code: 400, msg: "Invalid request" };
  } else if (
    userAuth.role === "admin" ||
    userAuth.role === "departmentHead" ||
    userAuth.role === "departmentLead" ||
    userAuth.role === "teamLead"
  ) {
    try {
      return {
        departments: await DepartmentModel.find({section: userAuth.section}).populate(["teams", "users"]),
        code: 200,
      };
    } catch (err) {
      return { code: 500, msg: err };
    }
  } else return { code: 403, msg: "Forbidden" };
};
export const getPlanning = async (startDate: Date, endDate: Date) => {
  const pipeline: PipelineStage[] = [
    {
      $match: {
        section: "אזור ראשי",
      },
    },
    {
      $lookup: {
        from: "teams",
        localField: "teams",
        foreignField: "_id",
        as: "teams",
      },
    },
    { $unwind: "$teams" },

    {
      $lookup: {
        from: "shifts",
        let: { teamId: "$teams._id" },
        pipeline: [
          {
            $match: {
              $expr: {
                $eq: ["$$teamId", { $arrayElemAt: ["$team", 0] }],
              },
            },
          },
          { $match: { title: "תורנות לילה" } },
        ],
        as: "shifts",
      },
    },
    { $unwind: { path: "$shifts", preserveNullAndEmptyArrays: true } },

    {
      $lookup: {
        from: "slots",
        let: { shiftId: "$shifts._id" },
        pipeline: [
          {
            $match: {
              $expr: {
                $and: [
                  { $eq: ["$shift", "$$shiftId"] },
                  { $gte: ["$date", new Date(startDate)] },
                  { $lte: ["$date", new Date(endDate)] },
                ],
              },
            },
          },
        ],
        as: "slots",
      },
    },

    { $unwind: { path: "$slots", preserveNullAndEmptyArrays: true } },

    {
      $lookup: {
        from: "users",
        localField: "slots.users",
        foreignField: "_id",
        as: "users",
      },
    },

    {
      $group: {
        _id: {
          departmentId: "$_id",
          departmentName: "$name",
          teamId: "$teams._id",
          teamName: "$teams.name",
          teamType: "$teams.type",
          date: "$slots.date",
        },
        users: { $push: "$users" },
      },
    },

    {
      $project: {
        _id: 0,
        department: "$_id.departmentName",
        team: "$_id.teamName",
        teamType: "$_id.teamType",
        date: "$_id.date",
        users: {
          $reduce: {
            input: "$users",
            initialValue: [],
            in: {
              $setUnion: [
                "$$value",
                {
                  $map: {
                    input: "$$this",
                    as: "user",
                    in: {
                      name: "$$user.name",
                      phone: "$$user.phone",
                    },
                  },
                },
              ],
            },
          },
        },
      },
    },
    {
      $group: {
        _id: { department: "$department", team: "$team", type: "$teamType" },
        dates: { $push: { date: "$date", users: "$users" } },
      },
    },
    { $sort: { "_id.department": 1, team: 1, date: 1 } },
  ];

  try {
    const [planning, nightDutyRows] = await Promise.all([
      DepartmentModel.aggregate(pipeline),
      getNightDutySlots(startDate, endDate),
    ]);
    return { departments: [...planning, ...nightDutyRows], code: 200 };
  } catch (err) {
    return { code: 500, msg: err };
  }
};

/**
 * People assigned to "תורנות לילה" slots whose team is NOT part of an
 * section-000 department (the department pipeline above never covers those
 * teams) are returned as a "תורנות לילה" group so they still show in the
 * dutyim table.
 */
const getNightDutySlots = async (
  startDate: Date,
  endDate: Date,
): Promise<any[]> => {
  // Teams already covered by the department pipeline
  const departments = await DepartmentModel.find({ section: "אזור ראשי" }).lean();
  const coveredTeamIds = departments.flatMap((m) => m.teams.map((t) => t));

  const pipeline: PipelineStage[] = [
    {
      $lookup: {
        from: "shifts",
        localField: "shift",
        foreignField: "_id",
        as: "shiftInfo",
      },
    },
    { $unwind: "$shiftInfo" },
    { $match: { "shiftInfo.title": "תורנות לילה" } },
    {
      $match: {
        date: { $gte: new Date(startDate), $lte: new Date(endDate) },
      },
    },
    { $unwind: { path: "$shiftInfo.team", preserveNullAndEmptyArrays: false } },
    {
      $lookup: {
        from: "teams",
        localField: "shiftInfo.team",
        foreignField: "_id",
        as: "teamInfo",
      },
    },
    { $unwind: { path: "$teamInfo", preserveNullAndEmptyArrays: false } },
    {
      $match: {
        "teamInfo._id": {
          $nin: coveredTeamIds.map(
            (id) => new mongoose.Types.ObjectId(id.toString()),
          ),
        },
      },
    },
    {
      $lookup: {
        from: "users",
        localField: "users",
        foreignField: "_id",
        as: "userDetails",
      },
    },
    // one doc per (slot, user) so the date-group can build a flat user set
    {
      $unwind: { path: "$userDetails", preserveNullAndEmptyArrays: false },
    },
    {
      $group: {
        _id: {
          team: "$teamInfo.name",
          type: "$teamInfo.type",
          date: "$date",
        },
        users: {
          $addToSet: {
            name: "$userDetails.name",
            phone: "$userDetails.phone",
          },
        },
      },
    },
    {
      $group: {
        _id: {
          department: "תורנות לילה",
          team: "$_id.team",
          type: "$_id.type",
        },
        dates: { $push: { date: "$_id.date", users: "$users" } },
      },
    },
    { $sort: { "_id.department": 1, team: 1, date: 1 } },
  ];

  return SlotModel.aggregate(pipeline);
};

export const updateDepartment = async (
  departmentId: mongoose.Types.ObjectId,
  departmentDto: Partial<Department>,
  userAuth: Express.User | undefined
) => {
  if (departmentDto === undefined) {
    return { code: 400, msg: "Invalid request, missing departmentDto" };
  }
  if (Object.keys(departmentDto).length === 0) {
    return { code: 400, msg: "Invalid request, missing departmentDto" };
  }
  if (typeof userAuth == "undefined") {
    return { code: 400, msg: "Invalid request, missing userAuth" };
  }
  if (departmentId == undefined || departmentId == null) {
    return { code: 400, msg: "Invalid request, missing departmentId" };
  }

  const departmentToUpdate = await DepartmentModel.findById(departmentId);
  if (!departmentToUpdate) {
    return { code: 401, msg: "Department not found" };
  } else if (userAuth.role == "admin") {
    try {
      return {
        team: await DepartmentModel.updateOne({ _id: departmentId }, departmentDto, {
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

export const deleteDepartment = async (
  departmentId: string,
  userAuth: Express.User | undefined
) => {
  if (typeof userAuth === "undefined") {
    return { code: 400, msg: "Invalid request, missing userAuth" };
  }
  if (departmentId === "") {
    return { code: 400, msg: "Invalid request, missing departmentId" };
  }
  if (departmentId === undefined) {
    return { code: 400, msg: "Invalid request, missing departmentId" };
  }
  const departmentToDelete = await DepartmentModel.findById(departmentId);
  if (!departmentToDelete) {
    return { code: 401, msg: "Department not found" };
  }
  if (userAuth.role == "admin") {
    try {
      await DepartmentModel.findOneAndDelete({ _id: departmentId });
      return { code: 200, msg: "Delete succeed" };
    } catch (err) {
      return { code: 500, msg: err };
    }
  } else return { code: 403, msg: "Forbidden" };
};
