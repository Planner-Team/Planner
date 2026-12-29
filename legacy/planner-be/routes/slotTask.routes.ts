import express from "express";

import { verify } from "../middlewares/get-user";
import { CustomRequestBody } from "../utils";
import AuthenticatedRequest from "../types/types";
import {
  createSlotTask,
  getSlotTaskById,
  updateSlotTask,
  deleteSlotTask,
  getAllSlotTasksByDay,
  updateSlotTaskElectron,
  getSlotTasksByUser,
  // getUserSlotTasks,
  getAllSlotTasksByRange,
} from "../controllers/slotTask.controllers";
import mongoose from "mongoose";
import { getOneUser } from "../controllers/users.controllers";

export interface GetAllSlotsTaskFilters {
  teamId: string;
  selectedDate: string;
}

export interface GetAllSlotsTaskBody {
  slotIds: string[];
}

export const slotTaskRouter = express.Router();

slotTaskRouter.post(
  "/getSlotTaskById",
  verify,
  async (req: CustomRequestBody<GetAllSlotsTaskBody>, res) => {
    const rawIds = req.body.slotIds;
    const slotIdsToMap = Array.isArray(rawIds) ? rawIds : [rawIds];
    const slotIds = slotIdsToMap
      .filter((id) => mongoose.Types.ObjectId.isValid(id))
      .map((id) => new mongoose.Types.ObjectId(id));

    if (slotIds.length === 0) {
      return res.status(200).json({ msg: "get the slotTask", slotTask: [] });
    }

    const status = await getSlotTaskById(slotIds, req.user);

    if (status.code !== 200) {
      res.status(status.code).json({ msg: status.msg, code: status.code });
    } else {
      res.status(200).json({
        msg: "get the slotTask",
        slotTask: status.slotTask,
      });
    }
  }
);

slotTaskRouter.post(
  "/getSlotTaskByRange",
  verify,
  async (req: CustomRequestBody<{ teamId: string; startDate: string; endDate: string }>, res) => {
    const status = await getAllSlotTasksByRange(req.body, req.user);
    if (status.code !== 200) {
      res.status(status.code).json({ msg: status.msg, code: status.code });
    } else {
      res.status(200).json({ msg: "get the slotTasks", slotTask: status.slotTask });
    }
  }
);


// slotTaskRouter.post(
//   "/getUserSlotTasks",
//   verify,
//   async (req: AuthenticatedRequest, res) => {
//     const status = await getUserSlotTasks(req.body?.selectedDate, req.body.teamId, req.user!);

//     if (status.code !== 200) {
//       res.status(status.code).json({ msg: status.msg, code: status.code });
//     } else {
//       res.status(200).json({
//         msg: "get the slotTask",
//         slotTask: status.slotTask,
//       });
//     }
//   }
// ); 

slotTaskRouter.post(
  "/getSlotTasksByUser",
  verify,
  async (req: AuthenticatedRequest, res) => {
    const status = await getOneUser(req.user, req.body?.socketId);

    if (status.code !== 200) {
      res.status(status.code).json({ msg: status.msg, code: status.code });
    } else {
      res.status(200).json({
        msg: status.msg,
        slotTask: status.msg,
      });
    }
  }
);

slotTaskRouter.post(
  "/getSlotTaskByDay",
  verify,
  async (req: CustomRequestBody<GetAllSlotsTaskFilters>, res) => {
    const status = await getAllSlotTasksByDay(req.body, req.user);

    if (status.code !== 200) {
      res.status(status.code).json({ msg: status.msg, code: status.code });
    } else {
      res.status(200).json({
        msg: status.msg,
        slotTask: status.slotTask,
      });
    }
  }
);

slotTaskRouter.post(
  "/create",
  verify,
  async (req: AuthenticatedRequest, res) => {
    const status = await createSlotTask(req.body, req.user);

    if (status.code !== 200) {
      res.status(status.code).json({ msg: status.msg, code: status.code });
    } else {
      res.status(200).json({
        msg: status.msg,
        slotTask: status.slotTask,
      });
    }
  }
);

slotTaskRouter.post(
  "/updateSlotTask",
  verify,
  async (req: AuthenticatedRequest, res) => {
    const status = await updateSlotTask(
      req.body.slotTaskId,
      req.body.newSlotTask,
      req.user
    );

    if (status.code !== 200) {
      res.status(status.code).json({ msg: status.msg, code: status.code });
    } else {
      res.status(200).json({
        msg: "update the slotTask",
        slotTask: status.slotTask,
      });
    }
  }
);

slotTaskRouter.post(
  "/deleteSlotTask",
  verify,
  async (req: AuthenticatedRequest, res) => {
    const status = await deleteSlotTask(req.body.slotTaskId, req.user);

    if (status.code !== 200) {
      res.status(status.code).json({ msg: status.msg, code: status.code });
    } else {
      res.status(200).json({
        msg: "delete the slotTask",
        slotTask: status.slotTask,
      });
    }
  }
);

// route for electron
slotTaskRouter.post(
  "/updateSlotTaskElectron",
  verify,
  async (req: AuthenticatedRequest, res) => {
    const status = await updateSlotTaskElectron(
      req.body.id,
      req.body.check,
      req.user
    );

    if (status.code !== 200) {
      res.status(status.code).json({ msg: status.msg, code: status.code });
    } else {
      res.status(200).json({
        msg: "update the slotTask",
        slotTask: status.slotTask,
      });
    }
  }
);