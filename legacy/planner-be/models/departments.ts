import mongoose, { Types } from "mongoose";

const Schema = mongoose.Schema;

export interface Department {
  name: string;
  section: string;
  subject: string;
  users: Types.ObjectId[];
  teams: Types.ObjectId[];
  color: string;
}

const department = new Schema<Department>({
  name: {
    type: String,
    required: true,
  },
  section: {
    type: String,
  },
  subject: {
    type: String,
    required: true,
  },
  users: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  ],
  teams: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Team",
      required: true,
    },
  ],
  color: String,
});

export const DepartmentModel = mongoose.model("Department", department);
