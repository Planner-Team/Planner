import { NextFunction, Request, Response } from "express";
import Joi, { number, string } from "joi";
import AuthenticatedRequest from "../types/types";

const validProfession = [
  "מקצוע 1",
  "מקצוע 2",
  "מקצוע 3",
  "מקצוע 4",
  "מקצוע 5",
  "מקצוע 6",
  "מקצוע 7",
  "מקצוע 8",
  "מקצוע 9",
  "מקצוע 10",
  "אחר"
  ];
const validsection = ["אזור 1", "אזור 2", "אזור 3", "אזור 4", "אזור 5", "אזור 6", "אזור 7", "אזור ראשי", "אחר", null];
const validvacationGroup = [
  "onceEveryThreeWeeks",
  "onceEveryTwoWeeks",
  "everyweeks",
];
const validvacationType = ["threeDays", "fourDays"];

export const createUserValidation = Joi.object({
  teamViewPermissions: Joi.array().required(),
  name: Joi.string().trim().required(),
  username: Joi.string().trim().required(),
  workId: Joi.string().max(7).optional().allow("", null),
  archive: Joi.array(),
  isonCall: Joi.boolean().required(),
  isManager: Joi.boolean().required(),
  activeDates: Joi.array(),
  role: Joi.string().required(),
  profession: Joi.string()
    .trim()
    .valid(...validProfession)
    .required(),
  active: Joi.boolean().required(),
  section: Joi.string()
    .valid(...validsection)
    .required(),
  vacationGroup: Joi.string()
    .valid(...validvacationGroup)
    .required(),
  vacationType: Joi.string()
    .valid(...validvacationType)
    .required(),
  vacationGroupIndex: Joi.number().required(),
  vacationTypeVersion: Joi.number(),
  createdAt: Joi.any().optional(),
  updatedAt: Joi.any().optional(),
  __v: Joi.any().optional(),
  _id: Joi.any().optional(),
  gender: Joi.string().optional(),
  level: Joi.string().optional(),
  endDate: Joi.any().optional(),
  phone: Joi.string().optional(),
});

export const ValidateNewUser = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  const { error: requestError } = createUserValidation.validate(req.body.user, {
    abortEarly: false,
  });

  if (requestError) {
    if (requestError.details) {
      res.status(400).json({
        message: "validation error in ValidateNewUser",
        errors: requestError.details.map((detail: any) => detail.message),
      });
      return;
    }
  } else {
    next();
  }
};
