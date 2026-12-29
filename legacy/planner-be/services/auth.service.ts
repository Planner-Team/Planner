import dotenv from "dotenv";
import jwt from "jsonwebtoken";
import { UserModel } from "../models/user";
dotenv.config();

/** Every visit to the app issues a new token, so an active user stays signed in. */
const TOKEN_LIFETIME = "12h";

/** Signs a login token that holds only the user's id, with no personal details. */
export const signUserToken = (userId: unknown): string =>
  jwt.sign({ _id: String(userId) }, process.env.JWT_SECRET ?? "", {
    expiresIn: TOKEN_LIFETIME,
  });

/**
 * Checks the token and loads the user as they are in the database now, so a
 * removed user or a changed role takes effect at once. Null when the user no
 * longer exists. `maxAge` also rejects the year-long tokens issued in the past.
 */
export const loadUserFromToken = async (
  token: string
): Promise<Express.User | null> => {
  const payload = jwt.verify(token, process.env.JWT_SECRET ?? "", {
    algorithms: ["HS256"],
    maxAge: TOKEN_LIFETIME,
  }) as { _id?: string };
  if (typeof payload._id !== "string") return null;

  const user = await UserModel.findById(payload._id).lean();
  // Plain JSON keeps ids as strings, which is what the controllers compare
  return user ? JSON.parse(JSON.stringify(user)) : null;
};
