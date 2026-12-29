import mongoose, { Schema, Document } from "mongoose";

export interface IGroup {
  name: string;
  shifts: string[];
}

export interface IInterTeamTable extends Document {
  name: string;
  createdBy: mongoose.Types.ObjectId;
  teams: mongoose.Types.ObjectId[];
  groups: IGroup[];
  createdAt: Date;
  isBlock: boolean;
}

const GroupSchema = new Schema<IGroup>({
  name: { type: String, required: true },
  shifts: [{ type: Schema.Types.ObjectId, ref: "Shift" }],
});

const InterTeamTableSchema: Schema = new Schema({
  name: { type: String, required: true },
  createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  teams: [{ type: Schema.Types.ObjectId, ref: "Team", required: true }],
  groups: [GroupSchema],
  isBlock: { type: Boolean, required: true },
});

export const InterTeamTableModel = mongoose.model<IInterTeamTable>(
  "InterTeamTable",
  InterTeamTableSchema
);
