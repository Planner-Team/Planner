import mongoose, { Types } from "mongoose";

const Schema = mongoose.Schema;

export interface Slot {
  users: Types.ObjectId[];
  date: Date;
  shift: Types.ObjectId;
  teamLeadNote: string;
  globalTasks: [
    {
      task: String;
      completed: Boolean;
    },
  ];
  departmentResponsible?: Types.ObjectId;
}

const slot = new Schema<Slot>(
  {
    users: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
    ],
    date: {
      type: Date,
      required: true,
    },

    shift: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Shift",
      required: true,
    },
    teamLeadNote: String,
    globalTasks: [
      {
        task: String,
        completed: Boolean,
      },
    ],
    departmentResponsible: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
    },
  },
  { timestamps: true }
);

export const SlotModel = mongoose.model("Slot", slot);
