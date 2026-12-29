import mongoose, { Types } from "mongoose";
import { Notification, NotificationModel } from "../models/notification";
import { GetAllNotificationFilters } from "../routes/notifications.routes";
import { User, UserModel } from "../models/user";
import { TeamModel, Team } from "../models/team";
export const getAllNotifications = async (
  filters: GetAllNotificationFilters,
  userAuth: Express.User | undefined
) => {
  const { teamId, endDate, startDate } = filters;
  if (teamId === "") {
    return { code: 400, msg: "Invalid request, missing teamId" };
  }
  if (typeof userAuth == "undefined") {
    return { code: 400, msg: "Invalid request" };
  } else {
    try {
      const filterObj = {
        team:
          mongoose.isObjectIdOrHexString(teamId) &&
          new mongoose.Types.ObjectId(teamId),
        date: {
          $gte: new Date(startDate),
          $lte: new Date(endDate),
        },
      };

      let allNotifiaction: Notification[] = (
        await NotificationModel.find(filterObj)
      );
      return { code: 200, allNotifiaction: allNotifiaction };
    } catch (err) {
      return { code: 500, msg: err };
    }
  }
};
export const getMessagesList = async (
  user: User | undefined,
  teamId: string,
  date: Date
) => {
  if (typeof user === "undefined") {
    return { code: 400, msg: "Invalid request" };
  } else {
    try {
      const notification = await NotificationModel.findOne({
        date: date,
        team: teamId,
      });
      if (notification === null) {
        return { msg: "no notification found", code: 201 };
      } else {
        return {
          msg: notification,
          code: 200,
        };
      }
    } catch (err) {
      return { code: 500, msg: err };
    }
  }
};
export const createNotification = async (
  user: User | undefined,
  notification: Notification
) => {
  
  if (typeof user === "undefined") {
    return { code: 400, msg: "Invalid request" };
  } else {
    try {
      if (user.role === "admin" || user.role === "teamLead") {
        await NotificationModel.create(notification);
        return { code: 200 };
      } else return { code: 403, msg: "Forbidden" };
    } catch (err) {
      return { code: 500, msg: err };
    }
  }
};
export const updateNotification = async (
  user: User | undefined,
  notificationId: string,
  messages: string[]
) => {
  if (typeof user === "undefined") {
    return { code: 400, msg: "Invalid request" };
  } else {
    try {
      if (user.role === "admin" || user.role === "teamLead") {
        const note = await NotificationModel.findByIdAndUpdate(notificationId, {
          messages: messages,
        });
        return { code: 200 };
      } else return { code: 403, msg: "Forbidden" };
    } catch (err) {
      return { code: 500, msg: err };
    }
  }
};

export const deleteNotification = async (
  notificationId: string,
  user: User | undefined
) => {
  if (typeof user === "undefined") {
    return { code: 400, msg: "Invalid request" };
  } else {
    try {
      if (user.role === "admin" || user.role === "teamLead") {
        await NotificationModel.findByIdAndDelete(notificationId);

        return { code: 200 };
      } else return { code: 403, msg: "Forbidden" };
    } catch (err) {
      return { code: 500, msg: err };
    }
  }
};
