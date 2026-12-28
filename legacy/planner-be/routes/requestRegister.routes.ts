import express from "express";
import AuthenticatedRequest from "../types/types";

import { verify } from "../middlewares/get-user";
import {
  createRequest,
  deleteRequest,
  getAllRequestByUsername,
  getRequestByUsername,
  updateRequest,
} from "../controllers/requestRegister.controllers";

export const registerRouter = express.Router();

registerRouter.get("/get/:username", async (req, res) => {
  const status = await getRequestByUsername(req.params.username);
  if (status?.code === 200) {
    return res.status(200).json({ allRequests: status.allRequests });
  }
  res.status(status?.code).json({ msg: status.msg });
});
registerRouter.get("/getAll/:role", async (req, res) => {
  const status = await getAllRequestByUsername(req.params.role);
  if (status?.code === 200) {
    return res.status(200).json({ allRequests: status.allRequests });
  }
  res.status(status?.code).json({ msg: status.msg });
});
registerRouter.post(
  "/create",

  async (req: AuthenticatedRequest, res) => {
    const status = await createRequest(req.body.request);
    if (status?.code === 200) {
      return res.status(200).json({ request: status.request });
    }
    res.status(status?.code).json({ msg: status.msg });
  }
);

registerRouter.put(
  "/update",
  verify,
  async (req: AuthenticatedRequest, res) => {
    const status = await updateRequest(req.body.request, req.user);
    if (status?.code === 200) {
      return res.status(200).json({ request: status.updateRequest });
    }
    res.status(status?.code).json({ msg: status.msg });
  }
);

registerRouter.delete(
  "/delete",
  verify,
  async (req: AuthenticatedRequest, res) => {
    const status = await deleteRequest(req.body.request, req.user);

    return res.status(status.code).json({ request: status.msg });
  }
);
