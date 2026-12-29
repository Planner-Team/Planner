import jwt from "jsonwebtoken";
import dotenv from "dotenv";
dotenv.config();
import mongoose from "mongoose";
import { calculateVacationSlots, updateVacationSlot } from "../utils";
import { UserModel } from "../models/user";
import { TeamModel, Team } from "../models/team";
import cron from "node-cron";
import {
  addUserAction,
  deleteUserPromisesAction,
  findActiveUserByUsernameAndRoleAction,
  findOneAndUpdateUserAction,
  updateDBAbsenceAction,
  updateOneSlotAction,
  UpdateOneTeamAction,
  UpdateOneUserAction,
  UpdateOneUserWithoutSetAction,
  updatePermissionForTeamAction,
} from "../services/users.service";
import {
  isAllTheConditionsGoodToUpdate,
  isTheOnlyTeamLeaderInTheTeamCheck,
  isUserActiveInAnotherTeam,
  isUserInTeam,
  theUserIsActiveInOtherTeamCheck,
  userInOtherTeamCheck,
} from "../utils/users.util";
import { getSlotTasksByUser } from "./slotTask.controllers";
import { updateUsersFromHR } from "../utils/addDetailsFromHR";
import { DepartmentModel } from "../models/departments";
import request from "request";
import { s3Client } from "../config/s3Client";
import {
  GetObjectCommand,
  PutObjectCommand,
  DeleteObjectCommand,
  StorageClass,
} from "@aws-sdk/client-s3";

// Interface for TeamPopulated
export interface TeamPopulated extends Omit<Team, "members"> {
  members: Express.User[];
}

// Function to identify a user by username
export const identifyUsername = async (userName: string) => {
  try {
    // Find users with the given username
    const users = await UserModel.find({ username: userName });
    if (users.length > 0) {
      // Generate tokens for existing users
      const tokens = users.map((user) => {
        const token = jwt.sign(user.toObject(), process.env.JWT_SECRET ?? "", {
          expiresIn: "365d",
        });
        return { token, user };
      });
      return tokens;
    } else {
      // Create a new user if no users are found
      const newUser = new UserModel({
        username: userName,
        role: "visitor",
        vacationGroup: "everyweeks",
      });
      await newUser.save();

      // Generate token for new user
      const token = jwt.sign(newUser.toObject(), process.env.JWT_SECRET ?? "", {
        expiresIn: "365d",
      });

      return { token, user: newUser };
      // return { status: 404, msg: "Users not found" };
    }
  } catch (e) {
    console.error(e);
    return [];
  }
};

// Function to create a new user
export const createUser = async (
  userDto: Express.User,
  userAuth: Express.User | undefined
) => {
  // Check if userDto is empty
  if (Object.keys(userDto).length === 0) {
    return { code: 400, msg: "Invalid request, missing user" };
  }
  // Check if userAuth is undefined
  if (typeof userAuth == "undefined") {
    return { code: 400, msg: "Invalid request, missing userAuth" };
  }
  // Check if user has required permissions
  else if (
    userAuth.role == "admin" ||
    ((userAuth.role === "departmentLead" ||
      userAuth.role === "departmentHead" ||
      userAuth.role === "teamLead") &&
      userAuth.teamViewPermissions.some((item) =>
        userDto.teamViewPermissions?.includes(item)
      ))
  ) {
    // Check if teamViewPermissions is not empty
    if (userDto.teamViewPermissions.length !== 0) {
      try {
        const targetTeamId = userDto.teamViewPermissions[0].toString();

        // Find all users with given username and role (there may be legacy duplicates)
        const matchingUsers = await UserModel.find({
          username: userDto.username,
          role: userDto.role,
        });

        if (isUserInTeam(matchingUsers, targetTeamId)) {
          return { code: 400, msg: "היוזר כבר קיים בצוות שלך" };
        }

        // Regular users can't be active in more than one team, regardless of
        // which role their other user document has.
        if (userDto.role === "readonly" || userDto.role === "teamLead") {
          const allUsersWithUsername = await UserModel.find({
            username: userDto.username,
          });
          const activeUsersInOtherTeam = allUsersWithUsername.filter((user) =>
            isUserActiveInAnotherTeam([user], targetTeamId)
          );
          const isAllowedonCallMultiTeam =
            userDto.isonCall &&
            activeUsersInOtherTeam.every((user: any) => user.isonCall);

          if (
            activeUsersInOtherTeam.length > 0 &&
            !isAllowedonCallMultiTeam
          ) {
            return { code: 400, msg: "היוזר כבר קיים בצוות אחר" };
          }
        }

        const checkUser = matchingUsers[0] as unknown as Express.User;

        if (checkUser) {
          // Check if user is already a member of the team
          const teamIndex = checkUser.teamViewPermissions.findIndex(
            (teamId) => teamId.toString() === targetTeamId
          );
          if (teamIndex === -1) {
            // New team
            // check if user is readOnly or m"m
            if (userDto.role === "readonly" || userDto.role === "teamLead") {
              // check if user is onCall or not
              if (!checkUser.isonCall || !userDto.isonCall) {
                // Check if user is active in another team
                const response = await userInOtherTeamCheck(checkUser, userDto);
                return response;
              } else {
                // onCall or trying to move to onCall
                try {
                  // Update user
                  await findOneAndUpdateUserAction(checkUser, userDto, {
                    isNew: true,
                  });
                } catch (err) {
                  console.log(err);
                }
                // Update team permissions
                await Promise.all(
                  userDto.teamViewPermissions.map(async (teamId) => {
                    await updatePermissionForTeamAction(teamId, checkUser);
                  })
                );
                return { code: 200, msg: "יוזר התווסף בהצלחה" };
              }
            } else {
              // Update user fields
              const {
                username,
                archive,
                teamViewPermissions,
                activeDates,
                ...fieldsToUpdate
              } = userDto;
              await UpdateOneUserAction(userDto, {
                set: { ...fieldsToUpdate },
              });
              // Update team
              await UpdateOneTeamAction(checkUser, userDto, {
                isNew: true,
                toRunValidators: true,
              });
              return { code: 200, msg: "יוזר התווסף בהצלחה" };
            }
          } else {
            // User is already a member of the team
            return { code: 400, msg: "היוזר כבר קיים בצוות שלך" };
          }
        } else {
          // Create a new user
          try {
            await addUserAction(userDto);
            // Remove visitor user with same username
            await UserModel.deleteOne({
              username: userDto.username,
              role: "visitor",
            });

            return { code: 200, msg: "יוזר התווסף בהצלחה" };
          } catch (error) {
            return { code: 500, msg: error };
          }
        }
      } catch (err) {
        console.log(err);
        return { code: 500, msg: err };
      }
    } else {
      // teamViewPermissions is empty
      return { code: 400, msg: "need to send teamViewPermissions" };
    }
  } else {
    // User does not have required permissions
    return { code: 403, msg: "Forbidden" };
  }
};
// updateDBAbsenceAction()
// Schedule a cron job to update DB absence Every Sunday at 3:00 AM
cron.schedule("0 3 * * 0", updateDBAbsenceAction);
// cron.schedule("0 3 1 */2 0", updateDBAbsenceAction);

// Run on every sunday and check if its the first sunday in the month - if it is: it will update the HR API detailes on users on 03:00 AM
cron.schedule("0 3 * * 0", async () => {
  console.log("Start CRON update from ");
  const today = new Date();
  const dayOfWeek = today.getDay(); // 0 = Sunday

  // If today is Sunday, check if it's the first week
  if (dayOfWeek === 0) {
    const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const firstSunday =
      firstDayOfMonth.getDay() === 0 ? 1 : 8 - firstDayOfMonth.getDay();

    // If today is within the first 7 days and is Sunday
    if (today.getDate() <= 7 && today.getDate() >= firstSunday) {
      await updateUsersFromHR();
    }
  }
});

// Function to get users of a team
export const getUsersOfTeam = async (
  teamId: mongoose.Types.ObjectId,
  userAuth: Express.User | undefined
) => {
  // Check if teamId is undefined or null
  if (teamId === undefined || teamId === null) {
    return { code: 400, msg: "Invalid request, missing teamId" };
  }
  // Check if userAuth is undefined
  if (typeof userAuth == "undefined") {
    return { code: 400, msg: "Invalid request" };
  }
  // Check if user has required permissions
  else if (
    userAuth.role == "admin" ||
    userAuth.teamViewPermissions.includes(teamId)
  ) {
    try {
      // Find team by id and populate with members
      return {
        users: await TeamModel.findById({ _id: teamId ?? "" }).populate(
          "members"
        ),
        code: 200,
      };
    } catch (err) {
      return { code: 500, msg: err };
    }
  } else {
    // User does not have required permissions
    return { code: 403, msg: "Forbidden" };
  }
};

// Function to get a single user
export const getOneUser = async (
  userAuth: Express.User | undefined,
  socketId: string
) => {
  // Check if userAuth is undefined
  if (typeof userAuth == "undefined") {
    return { code: 400, msg: "Invalid request" };
  }
  // Check if user has required permissions
  else if (
    userAuth.role === "admin" ||
    userAuth.role === "teamLead" ||
    userAuth.role === "readonly"
  ) {
    try {
      // Find users with given username and role
      const user = await UserModel.find({
        username: userAuth.username,
        role: { $in: ["teamLead", "readonly"] },
      });

      // Get user ids
      const userIds: mongoose.Types.ObjectId[] = user.map((user) => user._id);

      // Get slot tasks for users
      return await getSlotTasksByUser(userIds, socketId);
    } catch (err) {
      return { code: 500, msg: err };
    }
  } else {
    // User does not have required permissions
    return { code: 403, msg: "Forbidden" };
  }
};

// Function to get all users
export const getAllUsers = async (userAuth: Express.User | undefined) => {
  // Check if userAuth is undefined
  if (typeof userAuth === "undefined") {
    return { code: 400, msg: "Invalid request" };
  }
  // Check if user has required permissions
  else if (userAuth.role == "admin") {
    try {
      // Find all users
      return {
        users: (await UserModel.find({})).map((user) => user.toJSON()),
        code: 200,
      };
    } catch (err) {
      return { code: 500, msg: err };
    }
  } else {
    // User does not have required permissions
    return { code: 403, msg: "Forbidden" };
  }
};
export const getSectionManagers = async (
  userAuth: Express.User | undefined,
  section: string
) => {
  // Check if userAuth is undefined
  if (typeof userAuth === "undefined") {
    return { code: 400, msg: "Invalid request" };
  } else if (
    userAuth.role === "admin" ||
    userAuth.role === "teamLead" ||
    userAuth.role === "departmentLead" ||
    userAuth.role === "departmentHead"
  ) {
    try {
      // Find all users
      return {
        users: await UserModel.find({
          // isManager: true,
          section: section,
          role: { $ne: "taskAssigner" },
          isonCall: false,
        }),
        code: 200,
      };
    } catch (err) {
      return { code: 500, msg: err };
    }
  } else {
    // User does not have required permissions
    return { code: 403, msg: "Forbidden" };
  }
};
export const getDepartmentUsers = async (
  userAuth: Express.User | undefined,
  departmentId: string
) => {
  // Check if userAuth is undefined
  if (typeof userAuth === "undefined") {
    return { code: 400, msg: "Invalid request" };
  } else if (userAuth.role === "admin") {
    try {
      const departmentWithTeams = await DepartmentModel.findById(
        departmentId
      ).populate({
        path: "teams",
        populate: {
          path: "members",
          model: "User",
        },
      });

      // Find all users
      return {
        users: departmentWithTeams?.teams.flatMap((team: any) => team.members),
        code: 200,
      };
    } catch (err) {
      return { code: 500, msg: err };
    }
  } else {
    // User does not have required permissions
    return { code: 403, msg: "Forbidden" };
  }
};
// Function to update a user
export const updateUser = async (
  userId: string,
  currentTeam: string,
  userDto: Express.User,
  userAuth: Express.User | undefined
) => {
  /**
   * This function updates a user's information in the datawork.
   * It takes in the user's ID, the current team ID, the updated user data (userDto),
   * and the userAuth object which contains information about the user making the request.
   */

  // Check if the user data (userDto) is not undefined
  if (userDto === undefined) {
    return { code: 400, msg: "Invalid request, missing user" };
  }

  // Check if the user data (userDto) is not empty
  if (Object.keys(userDto).length === 0) {
    return { code: 400, msg: "Invalid request, missing user" };
  }

  // Check if the userAuth object is not undefined
  if (typeof userAuth === "undefined") {
    return { code: 400, msg: "Invalid request, missing userAuth" };
  }

  // Check if the user ID is valid
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    return {
      code: 400,
      msg: `Invalid request invalid userID ${userId} ${userDto.username}`,
    };
  }

  // Find the user to update by their ID
  const userToUpdate = await UserModel.findById(userId);

  // Check if the user exists
  if (!userToUpdate) {
    return { code: 404, msg: "User not found" };
  }

  /**
   * Check if the user is the only team leader in the team.
   * If they are, we need to handle this case separately to ensure that we don't remove the last team leader.
   */
  const response = await isTheOnlyTeamLeaderInTheTeamCheck(
    currentTeam,
    userDto
  );
  if (response?.code === 401) {
    return response;
  }

  /**
   * Check if the user exists in another team.
   * If they do, we need to handle this case separately to ensure that we don't create duplicate users.
   */
  const userExist = await findActiveUserByUsernameAndRoleAction(
    userToUpdate.username,
    userToUpdate.role
  );

  // Get the active teams for the user
  const teamActive: any = userExist?.teamViewPermissions.filter(
    (arch) => arch._id.toString() !== currentTeam
  );

  /**
   * Check if there is already a user with the same name and role in the team.
   * If there is, we need to handle this case separately to ensure that we don't create duplicate users.
   */
  const existingUserWithNewRole = await UserModel.findOne({
    _id: { $ne: userId },
    name: userDto.username,
    role: userDto.role,
  });

  // Check if the existing user is in the same team
  if (
    existingUserWithNewRole &&
    !userDto.isManager &&
    existingUserWithNewRole.role === userDto.role &&
    existingUserWithNewRole?.teamViewPermissions?.filter(
      (team) => team.toString() === currentTeam
    )?.length > 0
  ) {
    return {
      code: 400,
      msg: "User with same name and role already exists in the team",
    };
  }

  // Check if the existing user is in another team
  else if (
    existingUserWithNewRole &&
    !userDto.isManager &&
    existingUserWithNewRole.role === userDto.role &&
    existingUserWithNewRole?.teamViewPermissions?.filter(
      (team) => team.toString() !== currentTeam
    )?.length > 0
  ) {
    return {
      code: 400,
      msg: "User with same name and role already exists in another team",
    };
  }

  // Check if the existing user is in the same team and is manager
  else if (
    existingUserWithNewRole &&
    userDto.isManager &&
    existingUserWithNewRole.role === userDto.role &&
    existingUserWithNewRole?.teamViewPermissions?.filter(
      (team) => team.toString() === currentTeam
    )?.length > 0
  ) {
    return {
      code: 400,
      msg: "User with same name and role already exists in the team",
    };
  }

  // Check if the existing user is in another team and is manager
  else if (
    existingUserWithNewRole &&
    userDto.isManager &&
    existingUserWithNewRole.role === userDto.role &&
    existingUserWithNewRole?.teamViewPermissions?.filter(
      (team) => team.toString() === currentTeam
    )?.length === 0
  ) {
    // Update the existing user's team permissions
    existingUserWithNewRole.teamViewPermissions.push(
      mongoose.Types.ObjectId.createFromHexString(currentTeam)
    );
    existingUserWithNewRole.archive.push({
      team: mongoose.Types.ObjectId.createFromHexString(currentTeam),
      state: false,
    });
    existingUserWithNewRole.activeDates.push({
      team: mongoose.Types.ObjectId.createFromHexString(currentTeam),
      date: [],
    });
    await existingUserWithNewRole.save();
    return {
      code: 200,
      msg: "User updated successfully",
    };
  }

  /**
   * Check if the user is active in another team.
   * If they are, we need to handle this case separately to ensure that we don't create duplicate users.
   */
  const res = theUserIsActiveInOtherTeamCheck(
    userExist,
    currentTeam,
    userToUpdate,
    userDto,
    teamActive
  );
  if (res?.code === 401) {
    return res;
  }

  /**
   * Check if the user making the request has the required permissions to update the user.
   * If they do, we can proceed with updating the user.
   */
  if (
    userAuth.role == "admin" ||
    ((userAuth.role === "departmentLead" ||
      userAuth.role === "departmentHead" ||
      userAuth.role === "teamLead") &&
      userAuth.teamViewPermissions.some((team) =>
        userDto.archive.some((archivedTeam) => archivedTeam.team === team)
      ))
  ) {
    try {
      // Update the user's vacation slot
      if (
        userDto.isonCall ||
        !userDto.active ||
        userDto.archive.filter(
          (arch) => arch.team.toString() === currentTeam
        )[0].state
      ) {
        await updateVacationSlot(userToUpdate, userId);
      }

      // Check if the user is being restored from archive
      if (
        userToUpdate.archive.some(
          (arch) => arch.team.toString() === currentTeam && arch.state === true
        ) &&
        userDto.archive.some(
          (arch) => arch.team.toString() === currentTeam && arch.state === false
        )
      ) {
        // Update the user's team permissions
        userToUpdate.teamViewPermissions.push(
          mongoose.Types.ObjectId.createFromHexString(currentTeam)
        );
        userDto.teamViewPermissions.push(
          mongoose.Types.ObjectId.createFromHexString(currentTeam)
        );
      }

      // Check if all conditions are good to update the user
      if (isAllTheConditionsGoodToUpdate(userToUpdate, userDto, currentTeam)) {
        // Creating Absence Slots
        await updateVacationSlot(userToUpdate, userId);
        let vacationSlots = await calculateVacationSlots(userDto);

        for (const slot of vacationSlots) {
          try {
            await updateOneSlotAction(slot);
          } catch (err) {
            console.error(err);
          }
        }
      }

      // Update the user permissions and ensure there is no duplicates permissions
      let uniqueTeamViewPermissions = Array.from(
        new Set([
          ...userToUpdate.teamViewPermissions.map((team) => team.toString()),
          ...userDto.teamViewPermissions.map((team) => team.toString()),
        ])
      );

      if (
        userDto.archive.some(
          (arch) => arch.team.toString() === currentTeam && arch.state === true
        )
      ) {
        uniqueTeamViewPermissions = uniqueTeamViewPermissions.filter((team) => {
          if (team !== currentTeam) {
            return team;
          }
        });
      }
      // Update The User
      return {
        user: await UpdateOneUserWithoutSetAction(
          userId,
          userDto,
          uniqueTeamViewPermissions
        ),
        code: 200,
        msg: "User updated successfully",
      };
    } catch (err) {
      return { code: 500, msg: err };
    }
  } else {
    // User does not have required permissions
    return { code: 403, msg: "Forbidden" };
  }
};

// Function to delete a user
export const deleteUser = async (
  userId: string,
  userAuth: Express.User | undefined
) => {
  // Check if userAuth is undefined
  if (typeof userAuth === "undefined") {
    return { code: 400, msg: "Invalid request, missing userAuth" };
  }
  // Check if userId is empty
  if (userId === "") {
    return { code: 400, msg: "Invalid request, missing userId" };
  }
  // Check if userId is undefined
  if (userId === undefined) {
    return { code: 400, msg: "Invalid request, missing userId" };
  }
  // Find user to delete
  const userToDelete = await UserModel.findById(userId);
  if (!userToDelete) {
    return { code: 401, msg: "User not found" };
  }
  // Check if user has required permissions to delete
  if (userAuth.role == "admin") {
    try {
      // Delete user
      let userDto = await UserModel.findOneAndDelete({ _id: userId });
      if (userDto && userDto.teamViewPermissions.length > 0) {
        const updatePromises = userDto.teamViewPermissions.map((teamId) => {
          return deleteUserPromisesAction(teamId, userId);
        });
        await Promise.all(updatePromises);
      } else if (userDto && userDto.archive.length > 0) {
        const updatePromises = userDto.archive.map((arch) => {
          if (arch.state) {
            return deleteUserPromisesAction(arch.team, userId);
          }
        });
        await Promise.all(updatePromises);
      }
      return { code: 200, msg: "Delete succeed" };
    } catch (err) {
      return { code: 500, msg: err };
    }
  } else {
    // User does not have required permissions
    return { code: 403, msg: "Forbidden" };
  }
};

// IN DEVELOPEMENT - DON'T DELETE /////
const getUserPhoto = async (username) => {
  return new Promise((resolve, reject) => {
    request(
      {
        method: "POST",
        url: "https://hr-api.example.local/api/search",
        followRedirect: true,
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
        if (error) {
          console.error("Search request failed:", error);
          return reject(
            new Error(`Search request failed for ${username}: ${error.message}`)
          );
        }

        if (response.statusCode !== 200 && response.statusCode !== 201) {
          console.error(
            "Search API error:",
            response.statusCode,
            response.statusMessage
          );
          return reject(
            new Error(
              `Search API error for ${username}: ${response.statusCode} ${response.statusMessage}`
            )
          );
        }

        let photoId = "";
        try {
          const persons = JSON.parse(body);
          const person = persons[0];
          photoId = person?._id;
        } catch (parseError: any) {
          console.error("Parse error:", parseError);
          console.log("Raw body:", body);
          return reject(
            new Error(`Parse error for ${username}: ${parseError.message}`)
          );
        }

        if (!photoId || photoId.length === 0) {
          console.error("No photo ID found");
          return reject(new Error(`No photo ID found for ${username}`));
        }

        // SECOND REQUEST - GET USER PHOTO
        request(
          {
            method: "GET",
            url: `https://hr-api.example.local/api/user/image?userId=${photoId}`,
            followRedirect: true,
            headers: {
              Accept: "image/*,*/*;q=0.8",
              "accept-encoding": "gzip, deflate, br, zstd",
              "accept-language": "en-US,en;q=0.9",
              Cookie: process.env.HR_API_COOKIE ?? "",
            },
            rejectUnauthorized: false,
            encoding: null,
          },
          async (error, response, body) => {
            if (error) {
              console.error("Photo request failed:", error);
              return reject(
                new Error(
                  `Photo request failed for ${username}: ${error.message}`
                )
              );
            }

            if (response.statusCode !== 200) {
              console.error(
                "Photo API error:",
                response.statusCode,
                response.statusMessage
              );
              return reject(
                new Error(
                  `Photo API error for ${username}: ${response.statusCode} ${response.statusMessage}`
                )
              );
            }

            if (!body || body.length === 0) {
              console.error("Received empty response from photo API");
              return reject(
                new Error(`Empty response from photo API for ${username}`)
              );
            }

            // Upload to S3
            try {
              const uploadParams = {
                Bucket: "pictures",
                Body: body,
                Key: `${username}.jpg`,
                ContentType: "image/jpeg",
                StorageClass: "STANDARD_IA" as StorageClass,
              };
              console.log(s3Client);
              await s3Client.send(new PutObjectCommand(uploadParams));

              console.log(`✅ Photo uploaded successfully for ${username}`);
              resolve({ success: true, username: username });
            } catch (err: any) {
              console.error("S3 upload error:", err);
              reject(
                new Error(`S3 upload failed for ${username}: ${err.message}`)
              );
            }
          }
        );
      }
    );
  });
};

async function downloadAllPhotos() {
  const users = await UserModel.find({});
  const usernames = [...new Set(users.map((user) => user.username))];
  console.log(usernames);
  const results = await Promise.allSettled(
    usernames.map((username) => getUserPhoto(username))
  );

  results.forEach((result, index) => {
    if (result.status === "rejected") {
      console.error(
        `❌ Échec pour ${usernames[index]}:`,
        result.reason.message
      );
    } else {
      console.log(`✅ Succès pour ${usernames[index]}`);
    }
  });
}

// downloadAllPhotos();
///////////////

