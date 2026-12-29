import mongoose, { Types } from "mongoose";

const Schema = mongoose.Schema;

export interface Team {
  members: Types.ObjectId[];
  name: string;
  display: {
    date: { type: Date };
    active: { type: Boolean };
  };
  permitTaskAssign: Boolean;
  isVisibleValue: Boolean;
  tables: mongoose.Types.ObjectId[];
  section?: string;
  type:
    | 'web'
    | "סוג 1"
    | "סוג 2"
    | "סוג 3"
    | "סוג 4"
    | "סוג 5"
    | "סוג 6"
    | "סוג 7";
}

const team = new Schema<Team>(
  {
    members: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    name: {
      type: String,
      required: true,
      unique: true,
    },
    display: {
      date: { type: Date },
      active: { type: Boolean },
    },
    isVisibleValue: {
      type: Boolean,
      default: false,
    },
    permitTaskAssign: { type: Boolean },
    tables: [{ type: Schema.Types.ObjectId, ref: "InterTeamTable" }],
    section: { type: String },
    type: {
      type: String,
      enum: [
        'web',
        "סוג 1",
        "סוג 2",
        "סוג 3",
        "סוג 4",
        "סוג 5",
        "סוג 6",
        "סוג 7",
      ],
    },
  },
  { timestamps: true }
);

export const TeamModel = mongoose.model("Team", team);
