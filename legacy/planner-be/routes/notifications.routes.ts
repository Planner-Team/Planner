import express, {Request} from "express"; 
import { verify } from "../middlewares/get-user";
import AuthenticatedRequest from "../types/types";
import { CustomRequestBody } from "../utils";
import {
  createNotification,
  deleteNotification,
  getMessagesList,
  updateNotification,
  getAllNotifications,
} from "../controllers/notifications.controllers";
export const notificationRouter = express.Router();

export interface GetAllNotificationFilters {
  teamId: string;
  startDate: string;
  endDate: string;
}
notificationRouter.post(
  "/get-all",
  verify,
  async (req: CustomRequestBody<GetAllNotificationFilters>, res) => {
    const status = await getAllNotifications(req.body, req.user);
    if (status.code !== 200) {
      res.status(status.code).json({ msg: status.msg });
    } else
      res.status(status.code).json({ allNotification: status.allNotifiaction });
  }
);
notificationRouter.post(
  "/get-messages",
  verify,
  async (req: AuthenticatedRequest, res) => {
    const dateString = req.body.date;
    const date = new Date(dateString);

    const notification = await getMessagesList(req.user, req.body.teamId, date);
    if (notification.code === 200) {
      if (notification.msg) {
        res.status(200).json({ notification: notification.msg });
      }
    } else {
      if (notification.code === 201) {
        res.status(201).send("no notification found");
      } else {
        res.status(400).json("Invalid Request");
      }
    }
  }
);
notificationRouter.post(
  "/create-notification",
  verify,
  async (req: AuthenticatedRequest, res) => {
    const notification = await createNotification(
      req.user,
      req.body.notification
    );

    if (notification.code === 200) {
      res.status(200).json({ msg: 200 });
    } else {
      res.status(400).json("no notification found");
    }
  }
);

notificationRouter.put(
  "/update-notification/:notificationId",
  verify,
  async (req: AuthenticatedRequest, res) => {
    
    const notification = await updateNotification(
      req.user,
      req.params.notificationId,
      req.body.messages
    );

    if (notification.code === 200) {
      res.status(200).json({ msg: 200 });
    } else {
      res.status(400).json("invalid request");
    }
  }
);


notificationRouter.delete(
  "/delete-notification/:notificationId",
  verify,
  async (req: AuthenticatedRequest, res) => {
    const notification = await deleteNotification(
  
      req.params.notificationId,
      req.user
    );
    if (notification.code === 200) {
      res.status(200).json({ msg: 200 });
    } else {
      res.status(400).json("no notification found");
    }
  }
);
