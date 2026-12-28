import mongoose, { Types } from "mongoose";

const Schema = mongoose.Schema;

export interface VacationRequest {
  title: string;
  description: string;
  startDate: Date;
  endDate: Date;
  startTime?: string;  
  endTime?: string;  
  requestedBy: Types.ObjectId;
  teamId: Types.ObjectId;
  fullName: string;
  status: "approved" | "pending" | "rejected";
}

const vacationRequest = new Schema<VacationRequest>(
  {
    requestedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    fullName: {
      type: String,
      required: true,
    },
    teamId: {
      type: Schema.Types.ObjectId,
    },
    title: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      required: true,
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: true,
    },
    startTime: {         
      type: String,
    },
    endTime: {             
      type: String,
    },
    status: {
      type: String,
      enum: ["approved", "pending", "rejected"],
      default: "pending",
    },

  },
  { timestamps: true }
);

export const vacationRequestModel = mongoose.model(
  "vacationRequest",
  vacationRequest
);