import express from "express";
import AuthenticatedRequest from "../types/types";
import { User } from "../models/user";
import {
  createShift,
  deleteShift,
  getAllShiftsForsection,
  getAllShiftsForTeam,
  updateDailyTasks,
  updateShift,
  updateShiftPrioritization,
  updateSlotByTask,
  getAllShiftsForTable,
} from "../controllers/shifts.controllers";
import { verify } from "../middlewares/get-user";
import { validedShift } from "../middlewares/shiftValidation";

export const shiftRouter = express.Router();

/**
 * @swagger
 * /api/shifts/get-all:
 *  get:
 *    parameters:
 *      - in: query
 *        name: teamId

*        type: string
 */
shiftRouter.get("/get-all", verify, async (req: AuthenticatedRequest, res) => {
  const status = await getAllShiftsForTeam(
    (req.query as any).teamId,
    req.user as Express.User
  );
  if (status.code !== 200) {
    res.status(status.code).json({ msg: status.msg });
  } else res.status(status.code).json({ allShifts: status.allShifts });
});

shiftRouter.post(
  "/all-teams",
  verify,
  async (req: AuthenticatedRequest, res) => {
    const status = await getAllShiftsForTable(
      req.user as Express.User,
      req.body
    );
    if (status.code !== 200) {
      res.status(status.code).json({ msg: status.msg });
    } else res.status(status.code).json({ allShifts: status.allShifts });
  }
);
shiftRouter.get(
  "/get-all-section",
  verify,
  async (req: AuthenticatedRequest, res) => {
    const status = await getAllShiftsForsection(req.user as Express.User);
    if (status.code !== 200) {
      res.status(status.code).json({ msg: status.msg });
    } else res.status(status.code).json({ allShifts: status.allShifts });
  }
);

/**
 * @swagger
 * /api/shifts/create:
 *  post:
 *    parameters:
 *      - in: body
 *        name: title
 *        type: string
 *      - in: body
 *        name: color
 *        type: string
 */
shiftRouter.post(
  "/create",
  verify,
  validedShift,
  async (req: AuthenticatedRequest, res) => {
    const status = await createShift(
      req.body,
      req.user,
      (req.query as any).teamId
    );
    if (status.code !== 200) {
      res.status(status.code).json({ msg: status.msg });
    } else res.status(status.code).json({ shift: status.shift });
  }
);

shiftRouter.put("/update", verify, async (req: AuthenticatedRequest, res) => {
  const status = await updateShift(
    req.body.shiftId,
    req.body.shift,
    req.user,
    req.body.fromArchive
  );
  if (status.code !== 200) {
    res.status(status.code).json({ msg: status.msg });
  } else res.status(status.code).json({ shift: status.shift });
});

shiftRouter.put(
  "/updatePrioritization",
  verify,
  async (req: AuthenticatedRequest, res) => {
    const status = await updateShiftPrioritization(req.body.shifts, req.user);
    if (status.code !== 200) {
      res.status(status.code).json({ msg: status.msg });
    } else res.status(status.code).json({ shift: status.shifts });
  }
);

shiftRouter.put(
  "/updateDailyTasks",
  verify,
  async (req: AuthenticatedRequest, res) => {
    const status = await updateDailyTasks(
      req.body.shiftId,
      req.body.dailyTasks,
      req.user
    );
    if (status.code !== 200) {
      res.status(status.code).json({ msg: status.msg });
    } else {
      const { code } = await updateSlotByTask(
        req.body.shiftId,
        req.user,
        req.body.dailyTasks
      );
      res.status(code).json({ shift: status.shift });
    }
  }
);

shiftRouter.delete(
  "/delete",
  verify,
  async (req: AuthenticatedRequest, res) => {
    const status = await deleteShift((req.query as any).shiftId, req.user);
    if (status.code !== 200) {
      res.status(status.code).json({ msg: status.msg });
    } else res.status(status.code).json({ msg: status.msg });
  }
);
