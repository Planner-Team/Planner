import mongoose, { Types } from "mongoose";

const Schema = mongoose.Schema;

export interface RequestRegister {
  _id?: Types.ObjectId;
  fullname: string;
  username: string;
  workId: string;
  role: string;
  teamName: string;
  cause: string;
  status: "canceld" | "progress" | "confirm";
}

const requestRegister = new Schema<RequestRegister>({
  fullname: { type: String, required: true },
  username: { type: String, required: true },
  workId: { type: String },
  role: {
    type: String,
  },
  teamName: { type: String, required: true },
  cause: { type: String, required: true },
  status: { type: String, enum: ["canceld", "progress", "confirm"] },
});
export const RequestModal = mongoose.model("request_register", requestRegister);
