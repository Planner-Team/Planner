import { NextFunction, Request, Response } from "express";

/** True when a key anywhere in the value is a MongoDB operator or a field path. */
const hasOperatorKey = (value: unknown): boolean =>
  typeof value === "object" &&
  value !== null &&
  Object.entries(value).some(
    ([key, child]) =>
      key.startsWith("$") || key.includes(".") || hasOperatorKey(child)
  );

/**
 * Request objects reach database updates as they are. Without this check, an
 * operator inside them could write fields that the permission rules never saw.
 */
export function rejectOperators(req: Request, res: Response, next: NextFunction) {
  if (hasOperatorKey(req.body) || hasOperatorKey(req.query)) {
    return res.status(400).json({ message: "Invalid field name" });
  }
  next();
}
