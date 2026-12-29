import mongoose from "mongoose";
import {
  VacationRequest,
  vacationRequestModel,
} from "../models/vacationRequest";
import { managesTeams, toId } from "../utils/permissions";
import { getPersonaIds } from "../services/users.service";

export const createVacation = async (
  reqBody: VacationRequest,
  reqUser: Express.User | undefined
) => {
  try {
    const { title, description, startDate, endDate, startTime, endTime } = reqBody;

    if (!title || !description || !startDate || !endDate) {
      return { code: 400, msg: "חסר נתונים" };
    }

    if (title === 'אחר' && (!startTime || !endTime)) {
      return { code: 400, msg: "נא למלא שעת התחלה וסיום" };
    }

    const userId = reqUser?._id;
    const fullName = reqUser?.name;
    const teamId = reqUser?.teamViewPermissions;

    if (!userId || !teamId) {
      console.log("User not found or has no teamViewPermission");
      return {
        success: false,
        msg: "User not found or has no teamViewPermission",
        code: 401,
      };
    }

    const newVacation = new vacationRequestModel({
      title,
      description,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      ...(startTime && { startTime }),
      ...(endTime && { endTime }),
      requestedBy: userId,
      fullName: fullName,
      teamId: teamId,
      // הסרתי את: ...(roleUser === "teamLead" && { teamLeadApproved: true }),
    });

    const savedVacation = await newVacation.save();

    return {
      code: 201,
      success: true,
      msg: "החופשה נוצרה בהצלחה",
      data: savedVacation,
    };
  } catch (error) {
    console.error(" שגיאה ביצירת חופשה:", error);
    return {
      success: false,
      msg: "שגיאה ביצירת החופשה",
      code: 500,
    };
  }
};

export const getVacationRequest = async (reqUser: Express.User | undefined) => {
  const userId = reqUser?._id;
  const teamId = reqUser?.teamViewPermissions;

  if (!userId) {
    return {
      success: false,
      msg: "Invalid request, missing userId",
      code: 400,
    };
  }

  if (!reqUser) {
    return {
      success: false,
      msg: "Invalid request",
      code: 400,
    };
  }

  try {
    let requests: any;
  
    switch (reqUser.role) {
      case "teamLead":
        requests = await vacationRequestModel.find({ teamId: teamId });
        break;

      case "departmentLead":
        if (Array.isArray(teamId)) {
          requests = await vacationRequestModel.find({
            teamId: { $in: teamId },
          });
        } else {
          requests = await vacationRequestModel.find({ teamId: teamId });
        }
        break;

      case "readonly":
        requests = await vacationRequestModel.find({ requestedBy: userId });
        break;

      case "admin":
        requests = await vacationRequestModel.find();
        break;

      default:
        return {
          success: false,
          msg: "Unauthorized",
          code: 403,
        };
    }

    return {
      success: true,
      msg: "Requests retrieved successfully",
      code: 200,
      data: requests,
    };
  } catch (error) {
    console.error("Error fetching vacation requests:", error);
    return {
      success: false,
      msg: "Error fetching vacation requests",
      code: 500,
    };
  }
};

export const updateVacation = async (
  reqBody: { approved: boolean | null; reqId: mongoose.Types.ObjectId },
  reqUser: Express.User | undefined
) => {
  const userId = reqUser?._id;
  if (!userId) {
    return {
      success: false,
      msg: "Invalid request, missing userId",
      code: 400,
    };
  }
  if (!reqUser) {
    return {
      success: false,
      msg: "Invalid request",
      code: 400,
    };
  }

  try {
    const { reqId, approved } = reqBody;

    if (!reqId) {
      return { code: 400, msg: "חסר נתונים" };
    }

    const vacation = await vacationRequestModel.findById(reqId);
    if (!vacation) {
      return {
        success: false,
        msg: "Vacation not found",
        code: 404,
      };
    }

    // A lead decides only for their own team, and never on their own request
    const personaIds = await getPersonaIds(reqUser);
    const isAuthorized =
      (reqUser.role === "teamLead" || reqUser.role === "departmentLead") &&
      managesTeams(reqUser, [vacation.teamId]) &&
      !personaIds.has(toId(vacation.requestedBy));

    if (!isAuthorized) {
      return {
        success: false,
        msg: "Unauthorized: You are not authorized to update this vacation request",
        code: 403,
      };
    }

    let newStatus: "approved" | "rejected" | "pending";
    
    if (approved === true) {
      newStatus = "approved";
    } else if (approved === false) {
      newStatus = "rejected";
    } else {
      newStatus = "pending";
    }

    const updatedVacation = await vacationRequestModel.findByIdAndUpdate(
      reqId,
      { status: newStatus },
      { new: true, runValidators: true }
    );

    return {
      success: true,
      msg: "Vacation status updated successfully",
      code: 200,
      data: updatedVacation,
    };
  } catch (error) {
    console.error("Error updating vacation:", error);
    return {
      success: false,
      msg: "Error updating vacation request",
      code: 500,
    };
  }
};