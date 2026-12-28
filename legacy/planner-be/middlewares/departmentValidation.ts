import Joi from "joi";
import AuthenticatedRequest from "../types/types";
import { NextFunction, Response } from "express";

export const departmentValidator = Joi.object({
  name: Joi.string().trim().min(1).max(30).required(),
  section: Joi.string().trim().min(1).max(30).required(),
  subject: Joi.string().min(1).max(150).required(),
  users: Joi.array().required(),
  teams: Joi.array().required(),
  color: Joi.string().optional(),
  createdAt: Joi.any().optional(),
  updatedAt: Joi.any().optional(),
  __v: Joi.any().optional(),
  _id: Joi.any().optional(),
});

export const validateDepartment = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  const { error: requestError } = departmentValidator.validate(
    req.body.newDepartment,
    {
      abortEarly: false,
    }
  );
  if (requestError) {
    if (requestError.details) {
      res.status(400).json({
        message: "validation error in ValidateDepartment",
        errors: requestError.details.map((detail: any) => detail.message),
      });
      return;
    }
  } else {
    next();
  }
};
