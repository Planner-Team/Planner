import { Request, Response, NextFunction } from "express";
import dotenv from "dotenv";
dotenv.config();
import jwt, { TokenExpiredError } from "jsonwebtoken";
import AuthenticatedRequest from "../types/types";
import { UserModel } from "../models/user";
import mongoose from "mongoose";
import { Api } from "../services/users.service";
import { isManager } from "../utils/permissions";

export async function slotUsersToIds(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const users =
      req.route.path === "/update" ? req.body.slot.users : req.body.users;
    // Verify if its an array
    if (!Array.isArray(users)) {
      return res.status(400).json({ message: "Users must be an array" });
    }

    // Transform the usernames into ObjectIDs
    const userObjectIds: mongoose.Types.ObjectId[] = [];

    // For each user in the array
    for (const user of users) {
      // if already ObjecID
      if (mongoose.isValidObjectId(user)) {
        userObjectIds.push(new mongoose.Types.ObjectId(user));
      }
      // If string (username)
      else if (typeof user === "string") {
        // Search user by username
        const existingUser = await UserModel.findOne({ username: user });

        if (existingUser) {
          // Use his ObjectID
          userObjectIds.push(existingUser._id);
        } else {
          // Create new user. Only managers may add people this way.
          if (!isManager(req.user)) {
            return res.status(403).json({ message: "Forbidden" });
          }
          const extraFields: any = await Api(user);

          const newUser = new UserModel({
            username: user,
            role: "readonlyLead",
            isonCall: false,
            isManager: true,
            ...extraFields,
          });
          console.log("Create new user", user);
          const savedUser = await newUser.save();
          userObjectIds.push(savedUser._id);
        }
      }
    }
    // body.users is now array of ObjectIDs
    if (req.route.path === "/update") {
      req.body.slot.users = userObjectIds;
    } else {
      req.body.users = userObjectIds;
    }

    next();
  } catch (err) {
    console.error(err);
    if (err instanceof TokenExpiredError)
      return res.status(401).json({ message: "Token Expried", err });
    return res
      .status(403)
      .json({ message: "Invalid token, user forbidden", err });
  }
}
