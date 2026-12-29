import mongoose, { Types } from "mongoose";
const Schema = mongoose.Schema;

export interface ActiveDate {
  team: Types.ObjectId;
  date: Date[];
}

export interface Archive {
  team: Types.ObjectId;
  state: Boolean;
}
export interface User {
  _id: Types.ObjectId;
  teamViewPermissions: Types.ObjectId[];
  name: string;
  username: string;
  workId: string;
  profession: string;
  section: string;
  uniqueId?: string;
  active: boolean;
  activeDates: ActiveDate[];
  role:
    | "admin"
    | "teamLead"
    | "readonly"
    | "taskAssigner"
    | "departmentHead"
    | "departmentLead"
    | "readonlyLead"
    | "visitor";
  archive: Archive[];
  isonCall: boolean;
  isManager: boolean;
  isMonitor: boolean;
  vacationGroup: "onceEveryThreeWeeks" | "onceEveryTwoWeeks" | "everyweeks";
  vacationType: "threeDays" | "fourDays";
  vacationGroupIndex: number;
  gender?: "female" | "male";
  level?: string;
  endDate?: Date;
  phone: string;
  vacationTypeVersion?: number;
}

const activeDateSchema = new Schema<ActiveDate>({
  date: { type: [Date] },
  team: { type: mongoose.Schema.Types.ObjectId },
});
const archiveSchema = new Schema<Archive>({
  state: { type: Boolean },
  team: { type: mongoose.Schema.Types.ObjectId },
});

const user = new Schema<Express.User>(
  {
    teamViewPermissions: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Team",
      },
    ],
    name: String,
    username: {
      type: String,
    },
    workId: {
      type: String,
    },
    profession: {
      type: String,
      enum: [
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
        "אחר",
      ],
      default: "אחר",
    },
    section: {
      type: String,
      enum: ["אזור 1", "אזור 2", "אזור 3", "אזור 4", "אזור 5", "אזור 6", "אזור 7", "אזור ראשי", "אחר", null],
      default: "אחר",
    },
    active: Boolean,
    activeDates: {
      type: [activeDateSchema],
    },
    archive: [archiveSchema],
    role: {
      type: String,
      enum: [
        "admin",
        "departmentHead",
        "departmentLead",
        "readonlyLead",
        "taskAssigner",
        "teamLead",
        "readonly",
        "visitor",
      ],
    },
    isonCall: Boolean,
    isManager: Boolean,
    isMonitor: Boolean,
    vacationGroup: {
      type: String,
      enum: ["onceEveryThreeWeeks", "onceEveryTwoWeeks", "everyweeks"],
    },
    vacationType: {
      type: String,
      enum: ["threeDays", "fourDays"],
      required: false,
    },
    vacationGroupIndex: {
      type: Number,
      required: false,
    },
    gender: {
      type: String,
      enum: ["female", "male"],
      required: false,
    },
    level: {
      type: String,
      required: false,
    },
    endDate: {
      type: Date,

      required: false,
    },
    phone: {
      type: String,
    },
    vacationTypeVersion: {
      type: Number,
      required: false,
    },
  },
  { timestamps: true }
);

export const UserModel = mongoose.model("User", user);
