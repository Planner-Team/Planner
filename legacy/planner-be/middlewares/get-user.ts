import { Response, NextFunction } from "express";
import { JsonWebTokenError } from "jsonwebtoken";
import AuthenticatedRequest from "../types/types";
import { loadUserFromToken } from "../services/auth.service";

/** Tells the client to sign in again. Other 401 answers do not carry this code. */
const requireLogin = (res: Response) =>
  res
    .status(401)
    .json({ code: "AUTH_REQUIRED", message: "Authentication required" });

/** Identifies the user, including a visitor whose join request is not approved yet. */
export async function verifyWithVisitors(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  const [scheme, token] = (req.headers.authorization ?? "").split(" ");
  if (scheme !== "Bearer" || !token) return requireLogin(res);

  try {
    const user = await loadUserFromToken(token);
    if (!user) return requireLogin(res);
    req.user = user;
  } catch (err) {
    // Expired tokens are a kind of JsonWebTokenError. Never log the token itself.
    if (err instanceof JsonWebTokenError) return requireLogin(res);
    console.error("Failed to load the signed-in user", err);
    return res.status(500).json({ message: "general error" });
  }
  next();
}

/** The default guard: a signed-in user who was already approved. */
export function verify(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  return verifyWithVisitors(req, res, () => {
    if (req.user?.role === "visitor")
      return res.status(403).json({ message: "Forbidden" });
    next();
  });
}
