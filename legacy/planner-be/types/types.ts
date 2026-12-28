import { User } from "../models/user";
import { Request } from "express";

export default interface AuthenticatedRequest extends Request {
  user?: Express.User;
}
