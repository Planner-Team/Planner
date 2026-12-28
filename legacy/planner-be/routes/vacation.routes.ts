import express from "express";
import dotenv from "dotenv";
export const vacationRouter = express.Router();

import AuthenticatedRequest from "../types/types";
import { verify } from "../middlewares/get-user";
import {
  createVacation,
  getVacationRequest,
  updateVacation,
} from "../controllers/vacation.controllers";

dotenv.config();

vacationRouter.post(
  "/create",
  verify,
  async (req: AuthenticatedRequest, res: any) => {
    const status = await createVacation(req.body, req.user);
    res.status(status.code).json({ msg: status.msg });
  }
);
vacationRouter.get(
  "/get-request",
  verify,
  async (req: AuthenticatedRequest, res) => {
    const status = await getVacationRequest(req.user);
    if (status.code !== 200) {
      res.status(status.code).json({ msg: status.msg });
    } else res.status(status.code).json({ vacationRequest: status.data });
  }
);

vacationRouter.put(
  "/update-request",
  verify,
  async (req: AuthenticatedRequest, res) => {
    const status = await updateVacation(
      req.body,
      req.user
    );

    res
      .status(status.code)
      .json({ msg: status.msg, code: status.code, data: status.data });
  }
);
