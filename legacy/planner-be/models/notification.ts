import mongoose, { Types } from "mongoose";

const Schema = mongoose.Schema;

export interface Notification {
  date: Date;
  team: Types.ObjectId;
  messages: string[];
}

const notification = new Schema<Notification>({
  date: Date,
  team: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Team",
  },
  messages: [
    {
      type: String,
    },
  ],
});

export const NotificationModel = mongoose.model("Notification", notification);
