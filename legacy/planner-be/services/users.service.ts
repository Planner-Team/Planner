import { SlotModel } from "../models/slot";
import { TeamModel } from "../models/team";
import { UserModel } from "../models/user";
import { calculateVacationSlots } from "../utils";
import request from "request";

/**
 * All user records of the same person, as strings. One worker has a record per
 * role, and all of them share a username.
 */
export const getPersonaIds = async (
  user: Express.User
): Promise<Set<string>> => {
  const ids = user.username
    ? await UserModel.distinct("_id", { username: user.username })
    : [];
  return new Set([user._id.toString(), ...ids.map((id: any) => id.toString())]);
};

export const addUserAction = async (userDto: Express.User) => {
  try {
    const extraFields: any = await Api(userDto.username, userDto.name);
    const user = new UserModel({ ...userDto, ...extraFields });
    await user.save();
    if (user) {
      if (user.role === "readonly" || user.role === "teamLead") {
        if (!userDto.isonCall) {
          const vacationSlots = await calculateVacationSlots(user);
          for (const slot of vacationSlots) {
            await SlotModel.updateOne(
              {
                date: slot.date.hour(0),
                shift: slot.shift,
              },
              { $addToSet: { users: slot.users } },
              { upsert: true }
            );
          }
        }
      }
      userDto.teamViewPermissions.map(async (teamId) => {
        await TeamModel.updateOne(
          { _id: teamId },
          { $push: { members: user._id } },
          {
            new: true,
            runValidators: true,
          }
        );
      });
    }
  } catch (err) {
    console.log("Failed to add user", err);
  }
};

export const findOneAndUpdateUserAction = async (
  checkUser: Express.User,
  userDto: Express.User,
  options: {
    isNew: boolean;
  }
) => {
  try {
    await UserModel.findOneAndUpdate(
      { username: checkUser.username, role: checkUser.role },
      {
        $addToSet: {
          activeDates: userDto.activeDates,
          teamViewPermissions: userDto.teamViewPermissions[0],
          archive: {
            state: false,
            team: userDto.teamViewPermissions[0],
          },
        },
      },
      { new: options.isNew }
    );
  } catch (err) {
    console.log(err);
  }
};

export const UpdateOneUserAction = async (
  userDto: Express.User,
  options: {
    set: any;
  }
) => {
  try {
    await UserModel.updateOne(
      { username: userDto.username, role: userDto.role },
      {
        $set: options.set,
        $addToSet: {
          teamViewPermissions: userDto.teamViewPermissions[0],
          activeDates: userDto.activeDates,
          archive: {
            state: false,
            team: userDto.teamViewPermissions[0],
          },
        },
      }
    );
  } catch (err) {
    console.log(err);
  }
};

export const UpdateOneTeamAction = async (
  checkUser: Express.User,
  userDto: Express.User,
  options: {
    isNew: boolean;
    toRunValidators: boolean;
  }
) => {
  try {
    await TeamModel.updateOne(
      { _id: userDto.teamViewPermissions[0] },
      { $push: { members: checkUser._id } },
      {
        new: options.isNew,
        runValidators: options.toRunValidators,
      }
    );
  } catch (err) {
    console.log("failed to update user or team ", err);
  }
};

export const updateDBAbsenceAction = async () => {
  console.log(new Date(), "update the vacation of all");
  try {
    const users = await UserModel.find({
      $or: [
        { archive: { $elemMatch: { state: false } } },
        { archive: { $exists: false } },
        { archive: { $size: 0 } },
      ],
      isonCall: false,
      active: true,
      role: { $in: ["readonly", "teamLead"] },
    });
    console.log(users.length);
    await Promise.all(
      users.map(async (user) => {
        const vacationSlots = await calculateVacationSlots(user);
        await Promise.all(
          vacationSlots.map(async (slot) => {
            await SlotModel.updateOne(
              {
                date: slot.date.hour(0),
                shift: slot.shift,
              },
              { $addToSet: { users: slot.users } },
              { upsert: true }
            );
          })
        );
      })
    );
  } catch (err) {
    console.log(err);
  }
};

export const updateDBOnCallDateAction = async () => {
  try {
    let today = new Date();
    const twoWeeksAgo = new Date(today.getTime() - 14 * 24 * 60 * 60 * 1000);

    await UserModel.updateMany(
      {
        isonCall: true,
      },
      { $pull: { "activeDates.$[].date": { $lt: twoWeeksAgo } } }
    );
  } catch (err) {
    console.log(err);
  }
};

export const updatePermissionForTeamAction = async (
  teamId: any,
  checkUser: Express.User
) => {
  try {
    await TeamModel.updateOne(
      { _id: teamId },
      { $addToSet: { members: checkUser._id } },
      {
        new: true,
        runValidators: true,
      }
    );
  } catch (err) {
    console.log("Failed to update Team", err);
  }
};

export const findActiveUserByUsernameAndRoleAction = async (
  username: string,
  role:
    | "admin"
    | "teamLead"
    | "readonly"
    | "taskAssigner"
    | "departmentHead"
    | "departmentLead"
    | "readonlyLead"
    | "visitor"
) => {
  try {
    const userExist = await UserModel.findOne({
      username: username,
      role: role,
      "archive.state": false,
    }).populate("teamViewPermissions");
    return userExist;
  } catch (err) {
    console.log(err);
  }
};

export const updateOneSlotAction = async (slot: any) => {
  try {
    await SlotModel.updateOne(
      { date: slot.date.hour(0), shift: slot.shift },
      { $addToSet: { users: slot.users } },
      { upsert: true }
    ).exec();
  } catch (err) {
    console.log(err);
  }
};

export const UpdateOneUserWithoutSetAction = async (
  userId: any,
  userDto: Express.User,
  uniqueTeamViewPermissions: string[]
) => {
  try {
    const user = await UserModel.updateOne(
      { _id: userId },
      { ...userDto, teamViewPermissions: uniqueTeamViewPermissions },
      {
        new: true,
        runValidators: true,
      }
    );
    return user;
  } catch (err) {
    console.log(err);
  }
};

export const deleteUserPromisesAction = async (teamId: any, userId: any) => {
  return Promise.all([
    TeamModel.updateOne(
      { _id: teamId },
      { $pull: { members: userId } },
      {
        new: true,
        runValidators: true,
      }
    ),
    SlotModel.updateMany(
      { team: teamId },
      { $pull: { users: userId } },
      {
        new: true,
        runValidators: true,
      }
    ),
  ]);
};
export const Api = async (username: string, fullname?: string) => {
  return new Promise((resolve, reject) => {
    request(
      {
        method: "POST",
        url: "https://hr-api.example.local/api/search",
        followRedirect: false,
        headers: {
          "Content-Type": "application/json",
          Cookie: process.env.HR_API_COOKIE ?? "",
        },
        body: JSON.stringify({
          query: username,
          hierarchies: [],
          levels: [],
          exact: false,
          ignoreInactive: false,
        }),
        rejectUnauthorized: false,
      },
      (error, response, body) => {
        if (!error) {
          try {
            const persons = JSON.parse(body) || {};
            if (persons.length > 0) {
              const { endDate, sex, level, fullName, phoneNumber } =
                persons[0];
              const result = {
                endDate,
                gender: sex === "ז" ? "male" : "female",
                level,
                name: fullname ? fullname : fullName,
                phone: phoneNumber,
              };
              resolve(result);
            } else {
              resolve({});
            }
          } catch (err) {
            console.log(err);
            resolve({});
          }
        } else {
          console.log(error);
          resolve({});
        }
      }
    );
  });
};

export const getDirectoryMembers = async (team: string) => {
  const apiKey =
    team === "coordinators"
      ? process.env.API_KEY_COORDINATORS
      : process.env.API_KEY_MANAGERS;
  return new Promise((resolve, reject) => {
    request(
      `${process.env.DIRECTORY_API}/members?recursive=true`,
      {
        method: "GET",
        headers: {
          accept: "application/json",
          "X-API-KEY": apiKey!,
        },
        rejectUnauthorized: false,
      },
      (error, response, body) => {
        if (!error) {
          try {
            const persons = JSON.parse(body) || {};
            resolve(persons);
          } catch (err) {
            console.log(err);
            resolve({});
          }
        } else {
          console.log(error);
          resolve({});
        }
      }
    );
  });
};
