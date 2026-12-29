import express from "express";
import { CustomRequestBody } from "../utils";
import {
  createSlot,
  deleteSlot,
  getAllSlots,
  getSlots,
  updateSlot,
  updateElectronSlot,
  shabetzSlot,
} from "../controllers/slots.controllers";
import AuthenticatedRequest from "../types/types";
import { verify } from "../middlewares/get-user";
import { slotUsersToIds } from "../middlewares/slot-users";
import { updateVacationsByTeam } from "../utils/vacation_auto_hagim";

export const slotRouter = express.Router();

export interface GetAllSlotsFilters {
  teamIds: string[];
  startDate: string;
  endDate: string;
  includeShiftTypes?: string[];
  includeUsernames?: string[];
  all?: boolean;
}

slotRouter.post(
  "/get",
  verify,
  async (req: CustomRequestBody<GetAllSlotsFilters>, res) => {
    const status = await getSlots(req.body, req.user);
    if (status.code !== 200) {
      res.status(status.code).json({ msg: status.msg });
    } else res.status(status.code).json({ allSlots: status.allSlots });
  }
);

slotRouter.post(
  "/get-all/:socketId",
  verify,
  async (req: CustomRequestBody<GetAllSlotsFilters>, res) => {
    const status = await getAllSlots(req.body, req.user, req.params.socketId);
    if (status.code !== 200) {
      res.status(status.code).json({ msg: status.msg });
    }
    else res.status(status.code).json({ allSlots: status.allSlots });
  }
);

slotRouter.post(
  "/create/:socketId",
  [verify, slotUsersToIds],
  async (req: AuthenticatedRequest, res) => {
    const status = await createSlot(req.body, req.user, req.params.socketId);
    if (status.code !== 200) {
      res.status(status.code).json({ msg: status.msg });
    } else res.status(status.code).json({ slot: status.slot });
  }
);

slotRouter.post(
  "/shabetz",
  [verify, slotUsersToIds],
  async (req: AuthenticatedRequest, res) => {
    const status = await shabetzSlot(req.body, req.user);
    if (status.code !== 200) {
      res.status(status.code).json({ msg: status.msg });
    } else res.status(status.code).json({ slot: status.slot });
  }
);

slotRouter.put(
  "/update",
  [verify, slotUsersToIds],
  async (req: AuthenticatedRequest, res) => {
    const status = await updateSlot(req.body.slotId, req.body.slot, req.user);
    if (status.code !== 200) {
      res.status(status.code).json({ msg: status.msg });
    } else res.status(status.code).json({ updateSlot: status.updateSlot });
  }
);

//update from electron
slotRouter.put(
  "/updateFromElectron",
  verify,
  async (req: AuthenticatedRequest, res) => {
    const status = await updateElectronSlot(
      req.body.id,
      req.body.check,
      req.user
    );
    if (status.code !== 200) {
      res.status(status.code).json({ msg: status.msg });
    } else res.status(status.code).json({ updateSlot: status.updateSlot });
  }
);

slotRouter.delete("/delete", verify, async (req: AuthenticatedRequest, res) => {
  const status = await deleteSlot((req.query as any).slotId, req.user);
  if (status.code !== 200) {
    res.status(status.code).json({ msg: status.msg });
  } else res.status(status.code).json({ deleteSlot: status.msg });
});

slotRouter.post(
  "/vacance-auto",
  [verify],
  async (req: AuthenticatedRequest, res) => {
    const status = await updateVacationsByTeam(req.body.teamId);
    if (status.code !== 200) {
      res.status(status.code).json({ msg: status.msg, code: status.code });
    } else res.status(status.code).json({ msg: status.msg, code: status.code });
  }
);
