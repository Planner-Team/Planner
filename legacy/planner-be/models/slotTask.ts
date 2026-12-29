import mongoose, { ObjectId } from "mongoose";

const Schema = mongoose.Schema;

export interface SlotTaskDocument {
  slotId: ObjectId;
  date: Date;
  taskByUser: Array<{
    user: ObjectId;
    tasks: Array<{
      _id?: mongoose.Types.ObjectId;
      task: string;
      completed: boolean;
    }>;
  }>;
}

const slotTaskSchema = new Schema<SlotTaskDocument>({
  slotId: { type: mongoose.Schema.Types.ObjectId, ref: "Slot" },
  date: Date,
  taskByUser: [
    {
      user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      tasks: [
        {
          task: String,
          completed: Boolean,
        },
      ],
    },
  ],
});

export const SlotTaskModel = mongoose.model("SlotTask", slotTaskSchema);