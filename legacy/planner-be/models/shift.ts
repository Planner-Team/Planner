import mongoose, { Types } from "mongoose";
import { validateTimeFormat } from "../utils";

const Schema = mongoose.Schema;

export interface Shift {
  title: string;
  color: string;
  type: "shift" | "chore" | "absence" | "notification";
  startTime: string;
  endTime: string;
  isFullDay: boolean;
  daysOfWeek:
    | "sunday"
    | "monday"
    | "tuesday"
    | "wednesday"
    | "thursday"
    | "friday"
    | "saturday"[];
  notes: string;
  blocked: boolean;
  team: Types.ObjectId[];
  _id?: string;
  isActive: boolean;
  archives: boolean;
  prioritization: number;
  nonRecurring: boolean;
  isOperational: boolean;
  isDepartment: boolean;
  dailyTasks: {
    day: string;
    tasks: string[];
  }[];
  scaleValue: number;
  section?: string;
  issection?: boolean;
  staffing?: number;// כמות המשמרות
}

const shift = new Schema<Shift>(
  {
    title: {
      type: String,
      required: true,
    },

    type: {
      type: String,
      enum: ["shift", "chore", "absence", "notification"],
      required: true,
    },
    color: String,
    startTime: {
      type: String,
      validate: {
        validator: validateTimeFormat,
      },
      required: true,
    },
    endTime: {
      type: String,
      validate: {
        validator: validateTimeFormat,
      },
      required: true,
    },
    isFullDay: {
      type: Boolean,
      required: true,
    },
    blocked: {
      type: Boolean,
    },
    daysOfWeek: [
      {
        type: String,
        enum: [
          "sunday",
          "monday",
          "tuesday",
          "wednesday",
          "thursday",
          "friday",
          "saturday",
        ],
      },
    ],
    notes: String,

    isActive: {
      type: Boolean,
      required: true,
    },

    archives: {
      type: Boolean,
      required: true,
    },

    team: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Team",
        required: true,
      },
    ],
    prioritization: {
      type: Number,
    },
    nonRecurring: {
      type: Boolean,
    },
    isDepartment: {
      type: Boolean,
    },
    isOperational: {
      type: Boolean,
      default: false,
    },
    dailyTasks: [
      {
        day: {
          type: String,
          enum: [
            "sunday",
            "monday",
            "tuesday",
            "wednesday",
            "thursday",
            "friday",
            "saturday",
          ],
        },
        tasks: [String],
      },
    ],
    scaleValue: {
      type: Number,
      default: 1,
    },
    section: {
      type: String,
    },
    issection: {
      type: Boolean,
    },
    staffing: {
      type: Number,
      default: 0,
    }
  },
  { timestamps: true }
);
export const ShiftModel = mongoose.model("Shift", shift);
