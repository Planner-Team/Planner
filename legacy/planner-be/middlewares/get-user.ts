import { Request, Response, NextFunction } from "express";
import dotenv from "dotenv";
dotenv.config();
import jwt, { TokenExpiredError } from "jsonwebtoken";
import AuthenticatedRequest from "../types/types";

export function verify(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    let { authorization } = req.headers;

    if (authorization === undefined || !authorization.startsWith("Bearer ")) {
      return res
        .status(401)
        .end(JSON.stringify({ message: "Missing authorization header" }));
    }

    const token = authorization.substring("Bearer ".length);

    if (!token) {
      return res
        .status(401)
        .send({ auth: false, message: "No token provided." });
    }
    let payload = jwt.verify(
      token,
      process.env.JWT_SECRET ?? ""
    ) as Express.User;

    if (!payload) {
      return res.status(403).json({ message: "Forbidden" });
    }
    req.user = payload;
    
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
