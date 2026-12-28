import express from "express";
import {
  createTeam,
  deleteTeam,
  getMyTeams,
  updateTeam,
} from "../controllers/teams.controllers";
import {
  addDefaultChores,
  addDefaultAbscence,
  addDefaultShift,
} from "../controllers/shifts.controllers";
import { verify } from "../middlewares/get-user";
import AuthenticatedRequest from "../types/types";

export const teamRouter = express.Router();

teamRouter.post("/create", verify, async (req: AuthenticatedRequest, res) => {
  const status = await createTeam(req.body, req.user);
  if (status.code !== 200) {
    res.status(status.code).json({ msg: status.msg });
  } else {
    addDefaultChores((status.team?._id ?? -1).toString());
    addDefaultAbscence((status.team?._id ?? -1).toString());
    if (status.team?.section === "אזור ראשי") {
      addDefaultShift((status.team?._id ?? -1).toString());
    }
    res.status(200).json({ msg: "create-team", team: status.team });
  }
});

teamRouter.get(
  "/get-my-teams",
  verify,
  async (req: AuthenticatedRequest, res) => {
    const status = await getMyTeams(req.user);
    if (status.code !== 200) {
      res.status(status.code).json({ msg: status.msg });
    } else res.status(status.code).json({ teams: status.teams });
  }
);

teamRouter.put("/update", verify, async (req: AuthenticatedRequest, res) => {
  const status = await updateTeam(req.body.teamId, req.body.team, req.user);
  if (status.code !== 200) {
    res.status(status.code).json({ msg: status.msg });
  } else res.status(status.code).json({ team: status.team });
});

teamRouter.delete("/delete", verify, async (req: AuthenticatedRequest, res) => {
  const status = await deleteTeam((req.query as any).teamId, req.user);
  if (status.code !== 200) {
    res.status(status.code).json({ msg: status.msg });
  } else res.status(status.code).json({ msg: status.msg });
});
