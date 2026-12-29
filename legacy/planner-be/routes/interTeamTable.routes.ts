import express from "express";
import { CustomRequestBody } from "../utils";
import {
  createTable,
  deleteTable,
  getAllTables,
  updateTable,
} from "../controllers/interTeamTable.controllers";
import AuthenticatedRequest from "../types/types";
import { verify } from "../middlewares/get-user";

export const tableRouter = express.Router();

tableRouter.get(
  "/get-all/:isBlock",
  verify,
  async (req: AuthenticatedRequest, res) => {
    const { isBlock } = req.params;
    const status = await getAllTables(req.user, isBlock);
    if (status.code !== 200) {
      res.status(status.code).json({ msg: status.msg });
    } else res.status(status.code).json({ allTables: status.allTables });
  }
);

tableRouter.post("/create", verify, async (req: AuthenticatedRequest, res) => {
  const status = await createTable(req.body, req.user);
  if (status.code !== 200) {
    res.status(status.code).json({ msg: status.msg });
  } else res.status(status.code).json({ table: status.table });
});

tableRouter.put("/update", verify, async (req: AuthenticatedRequest, res) => {
  const status = await updateTable(req.body.tableId, req.body.table, req.user);
  if (status.code !== 200) {
    res.status(status.code).json({ msg: status.msg });
  } else res.status(status.code).json({ updateTable: status.updateTable });
});

tableRouter.delete("/delete", verify, async (req: AuthenticatedRequest, res) => {

  
  const status = await deleteTable((req.query as any).tableId, req.user);
  if (status.code !== 200) {
    res.status(status.code).json({ msg: status.msg });
  } else res.status(status.code).json({ deleteTable: status.msg });
});
