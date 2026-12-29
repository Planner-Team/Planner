import { Types } from "mongoose";
import { Slot, SlotModel } from "../models/slot";
import fs from "fs";
import path from "path";

interface createSlotProps {
  teamId: Types.ObjectId;
  users: Types.ObjectId[];
  shift: Types.ObjectId;
  tasks: Types.ObjectId;
}

const createFakeSlot = (props: createSlotProps): void => {
  const slotDto: Slot = {
    users: props.users,
    date: new Date(),
    shift: props.shift,
    tasks: props.tasks,
    teamLeadNote: "888",
    globalTasks: [
      {
        task: "5555",
        completed: false,
      },
    ],
  };
  new SlotModel(slotDto).save();
};

export const createSlotsFromJson = (teamsJsonPath: string, usersJsonPath: string, shiftsJsonPath: string): void => {
  // Read JSON files
  const teamsJson = JSON.parse(fs.readFileSync(teamsJsonPath, "utf8"));
  const usersJson = JSON.parse(fs.readFileSync(usersJsonPath, "utf8"));
  const shiftsJson = JSON.parse(fs.readFileSync(shiftsJsonPath, "utf8"));

  // Assuming the JSON files contain arrays of objects with _id property
  const users = usersJson.map((user) => new Types.ObjectId(user._id.$oid));
  const teams = teamsJson.map((team) => new Types.ObjectId(team._id.$oid));
  const shifts = shiftsJson.map((shift) => new Types.ObjectId(shift._id.$oid));

  // Create tasks
  const tasks:Types.ObjectId[] = [];
  for (let i = 0; i < 50000; i++) {
    // Create a new task for each slot
    const task = new Types.ObjectId();
    tasks.push(task);
  }

  // Create slots
  const slotsProps: createSlotProps[] = [];
  for (let i = 0; i < 50000; i++) {
    const slotProps: createSlotProps = {
      teamId: teams[i % teams.length],
      users: [users[i % users.length]],
      shift: shifts[i % shifts.length],
      tasks: tasks[i],
    };
    slotsProps.push(slotProps);
  }

  // Create slots in datawork
  slotsProps.forEach((props) => {
    createFakeSlot(props);
  });
};

// Usage
// createSlotsFromJson("./planner.slots.json", "./planner.users.json", "./planner.shifts.json");