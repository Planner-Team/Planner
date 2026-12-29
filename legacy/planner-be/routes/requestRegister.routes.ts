import express from "express";
import AuthenticatedRequest from "../types/types";

import { verify, verifyWithVisitors } from "../middlewares/get-user";
import {
  createRequest,
  deleteRequest,
  getAllRequestByUsername,
  getRequestByUsername,
  updateRequest,
} from "../controllers/requestRegister.controllers";

export const registerRouter = express.Router();

registerRouter.get("/get/:username", verifyWithVisitors, async (req: AuthenticatedRequest, res) => {
  const status = await getRequestByUsername(req.params.username, req.user);
  if (status?.code === 200) {
    return res.status(200).json({ allRequests: status.allRequests });
  }
  res.status(status?.code).json({ msg: status.msg });
});
// The role in the address is ignored. The client still sends it.
registerRouter.get("/getAll/:role", verify, async (req: AuthenticatedRequest, res) => {
  const status = await getAllRequestByUsername(req.user);
  if (status?.code === 200) {
    return res.status(200).json({ allRequests: status.allRequests });
  }
  res.status(status?.code).json({ msg: status.msg });
});
registerRouter.post(
  "/create",
  verifyWithVisitors,
  async (req: AuthenticatedRequest, res) => {
    const status = await createRequest(req.body.request, req.user);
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
  verifyWithVisitors,
  async (req: AuthenticatedRequest, res) => {
    const status = await deleteRequest(req.body.request, req.user);

    return res.status(status.code).json({ request: status.msg });
  }
);
