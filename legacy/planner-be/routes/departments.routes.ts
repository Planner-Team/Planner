import express from "express";
import dotenv from "dotenv";
export const departmentRouter = express.Router();
import AuthenticatedRequest from "../types/types";
import { verify } from "../middlewares/get-user";
import { validateDepartment } from "../middlewares/departmentValidation";
import {
  createDepartment,
  deleteDepartment,
  getAllDepartments,
  getPlanning,
  updateDepartment,
} from "../controllers/departments.controllers";

dotenv.config();

departmentRouter.post(
  "/create",
  verify,
  validateDepartment,
  async (req: AuthenticatedRequest, res: any) => {
    const status = await createDepartment(req.body, req.user);
    res.status(status.code).json({ msg: status.msg, code: status.code });
  }
);

departmentRouter.get(
  "/get-all",
  verify,
  async (req: AuthenticatedRequest, res) => {
    const status = await getAllDepartments(req.user);
    if (status.code !== 200) {
      res.status(status.code).json({ msg: status.msg });
    } else
      res
        .status(status.code)
        .json({ departments: status.departments, msg: status.msg });
  }
);

departmentRouter.post(
  "/get-planning",
  verify,
  async (req: AuthenticatedRequest, res) => {
    const status = await getPlanning(req.body.startDate, req.body.endDate);
    if (status.code !== 200) {
      res.status(status.code).json({ msg: status.msg });
    } else
      res
        .status(status.code)
        .json({ departments: status.departments, msg: status.msg });
  }
);

departmentRouter.delete(
  "/delete",
  verify,
  async (req: AuthenticatedRequest, res) => {
    const status = await deleteDepartment(
      (req.query as any).departmentId,
      req.user
    );
    if (status.code !== 200) {
      res.status(status.code).json({ msg: status.msg });
    } else res.status(status.code).json({ msg: status.msg });
  }
);

departmentRouter.put(
  "/update",
  verify,
  validateDepartment,
  async (req: AuthenticatedRequest, res) => {
    const status = await updateDepartment(
      req.body.departmentId,
      req.body.newDepartment,
      req.user
    );
    res.status(status.code).json({ msg: status.msg, code: status.code });
  }
);
