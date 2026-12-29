import "express";
import "passport";
import { Types } from "mongoose";
import { User as IUser } from "../models/user";

declare global {
  namespace Express {
    interface User extends IUser {
    }
    interface Request {
      domainUser?: { username?: string };
    }
  }
}
