import Joi from "joi";
import AuthenticatedRequest from "../types/types";
import { NextFunction, Response } from "express";

const validTypes = ["shift", "chore", "absence", "notification"];
const validDaysOfWeek = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];

export const createValidShift = Joi.object({
  title: Joi.string().trim().required(),
  color: Joi.string().trim().required().allow("", null),
  type: Joi.valid(...validTypes).required(),
  startTime: Joi.string().required(),
  endTime: Joi.string().required(),
  isFullDay: Joi.boolean(),
  daysOfWeek: Joi.array()
    .items(Joi.string().valid(...validDaysOfWeek))
    .min(1),
  notes: Joi.string().allow("", null),
  blocked: Joi.boolean(),
  team: Joi.array().required(),
  isActive: Joi.boolean().required(),
  archives: Joi.boolean().required(),
  nonRecurring: Joi.boolean().required(),
  isOperational: Joi.boolean().required(),
  isDepartment: Joi.boolean().required(),
  prioritization: Joi.number(),
  scaleValue: Joi.number().required(),
  dailyTasks: Joi.array().allow("", null),
  issection: Joi.boolean(),
  section: Joi.string(),
  staffing: Joi.number(),
});
export const createValidAbsenceAndChore = Joi.object({
  title: Joi.string().trim().required(),
  color: Joi.string().trim().required().allow("", null),
  type: Joi.valid(...validTypes).required(),
  startTime: Joi.string().required(),
  endTime: Joi.string().required(),
  isFullDay: Joi.boolean(),
  blocked: Joi.boolean(),
  daysOfWeek: Joi.array()
    .items(Joi.string().valid(...validDaysOfWeek))
    .allow("", null),
  notes: Joi.string().allow("", null),
  team: Joi.array().required(),
  isActive: Joi.boolean().required(),
  isDepartment: Joi.boolean(),
  archives: Joi.boolean().required(),
  nonRecurring: Joi.boolean().required(),
  isOperational: Joi.boolean().required(),
  scaleValue: Joi.number().required(),
  staffing: Joi.number(),
});

export const validedShift = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  const type = req.body.type;
  const nonRecurringShift = req.body.nonRecurring;
  if (!validTypes.includes(type)) {
    return res.status(400).json({
      message: `Invalid type: ${type}`,
    });
  }
  const joiScema =
    // its mean regular shift
    type === "shift" && !nonRecurringShift
      ? createValidShift
      : createValidAbsenceAndChore;

  const { error: requestError } = joiScema.validate(req.body, {
    abortEarly: false,
  });

  if (requestError) {
    if (requestError.details) {
      return res.status(400).json({
        message: `validation error in createValidShift-${type}`,
        errors: requestError.details.map((detail: any) => detail.message),
      });
    }
  } else {
    next();
  }
};
