import { ObjectId } from "mongoose";
import mongoose from "mongoose";
import { SlotModel } from "../models/slot";
import { SlotTaskDocument, SlotTaskModel } from "../models/slotTask";
import { GetAllSlotsTaskFilters } from "../routes/slotTask.routes";
import { ShiftModel } from "../models/shift";
import { Server } from "socket.io";
import { getSocketInstance } from "../socket";
import {
  canAssignToShift,
  isAdmin,
  managesTeams,
  toId,
} from "../utils/permissions";
import { SLOT_USER_SELECT } from "../utils/slotUsers";
import { findManagedSlotIds, findShiftOfSlot } from "../services/slots.service";
import { getPersonaIds } from "../services/users.service";

/** Roles that write task lists: an admin, or the lead of the slot's own team. */
const isTaskManagerRole = (user: Express.User | undefined) =>
  isAdmin(user) || user?.role === "teamLead";

/** True when the user writes the task lists of this slot's team. */
const managesTasksOfSlot = async (
  user: Express.User | undefined,
  slotId: unknown,
) =>
  isAdmin(user) ||
  (isTaskManagerRole(user) &&
    managesTeams(user, (await findShiftOfSlot(slotId))?.team));

let io: Server | null = null;

type SlotIdInput = string | mongoose.Types.ObjectId | mongoose.Types.ObjectId[];
const toObjectIdArray = (slotId: SlotIdInput): mongoose.Types.ObjectId[] => {
  const arr: any[] = Array.isArray(slotId) ? slotId : [slotId];
  return arr.map((id) =>
    typeof id === "string" ? new mongoose.Types.ObjectId(id) : id,
  );
};

// getSlotTaskById — add optional socketId, join after fetch (before return 200)
export const getSlotTaskById = async (
  slotId: SlotIdInput,
  userAuth: Express.User | undefined,
  socketId?: string,
) => {
  if (!slotId) return { code: 400, msg: "Invalid request, missing slotTaskId" };
  if (!userAuth) return { code: 401, msg: "Unauthorized" };
  try {
    const ids = toObjectIdArray(slotId);
    let slotTask: any = await SlotTaskModel.find({
      slotId: { $in: ids },
    }).populate("taskByUser.user", SLOT_USER_SELECT);
    if (!slotTask || slotTask.length === 0)
      return { code: 200, slotTask: [] };

    if (!isAdmin(userAuth)) {
      const userId = userAuth._id.toString();
      // A team lead sees everyone's tasks only in the teams they manage
      const managedSlots = isTaskManagerRole(userAuth)
        ? await findManagedSlotIds(ids, userAuth)
        : new Set<string>();
      slotTask = slotTask.map((task: any) => {
        if (managedSlots.has(toId(task.slotId))) return task;
        const plain = task.toObject ? task.toObject() : task;
        const filtered = plain.taskByUser.filter(
          (entry: any) =>
            entry.user?._id?.toString() === userId ||
            entry.user?.toString() === userId,
        );
        return { ...plain, taskByUser: filtered };
      });
      if (slotTask.every((task: any) => task.taskByUser.length === 0))
        return { code: 200, slotTask: [] };
    }

    // join slot rooms so SlotTask mutations reach this client
    if (socketId) {
      const io = getSocketInstance();
      const socket = io.sockets.sockets.get(socketId);
      if (socket) {
        slotTask.forEach((t: any) => socket.join(t.slotId.toString()));
      }
    }
    return { code: 200, slotTask };
  } catch (err) {
    return { code: 500, msg: err };
  }
};

export const createSlotTask = async (
  slotTaskDto: SlotTaskDocument,
  userAuth: Express.User | undefined,
) => {
  io = getSocketInstance();

  if (!(await managesTasksOfSlot(userAuth, slotTaskDto.slotId))) {
    return { code: 403, msg: "Forbidden" };
  }

  const normalizedTaskByUser = (slotTaskDto.taskByUser ?? []).map(
    (entry: any) => {
      if (entry && Array.isArray(entry.tasks)) {
        return entry;
      }
      return {
        user: entry._id ?? entry,
        tasks: entry.tasks ?? [],
      };
    },
  );

  const payload = {
    ...slotTaskDto,
    taskByUser: normalizedTaskByUser,
  };

  try {
    // One SlotTask per (slotId, date) — never create a second one.
    const existing = await SlotTaskModel.findOne({
      slotId: payload.slotId,
      date: payload.date,
    });

    let saved;
    if (existing) {
      // Merge instead of overwrite: keeps everyone's existing tasks,
      // and only adds tasks that aren't already present for that user.
      const map = new Map(
        existing.taskByUser.map((entry: any) => [
          entry.user?._id?.toString() ?? entry.user?.toString(),
          entry,
        ]),
      );

      for (const entry of payload.taskByUser ?? []) {
        const uid = entry.user?._id?.toString() ?? entry.user?.toString();
        const existingEntry = map.get(uid);
        if (existingEntry) {
          for (const task of entry.tasks ?? []) {
            const alreadyExists = existingEntry.tasks.some(
              (et: any) => (et.task ?? "") === (task.task ?? ""),
            );
            if (!alreadyExists) existingEntry.tasks.push(task);
          }
        } else {
          existing.taskByUser.push(entry);
        }
      }

      saved = await existing.save();
    } else {
      saved = await SlotTaskModel.create(payload);
    }

    const result = await SlotTaskModel.findById(saved._id).populate(
      "taskByUser.user",
      SLOT_USER_SELECT,
    );
    io.to(result!.slotId.toString()).emit("slotUpdate", "refetch");
    return { code: 200, slotTask: result };
  } catch (err) {
    return { code: 500, msg: err };
  }
};

export const updateSlotTask = async (
  slotTaskId: ObjectId,
  slotTaskDto: Partial<SlotTaskDocument>,
  userAuth: Express.User | undefined,
) => {

  if (!userAuth) {
    return { code: 401, msg: "Unauthorized" };
  }
  const userId = userAuth._id.toString();

  try {
    io = getSocketInstance();

    const existing = await SlotTaskModel.findById(slotTaskId);
    if (!existing) {
      return { code: 404, msg: "Slot Task not found" };
    }

    const isAdminOrLead = await managesTasksOfSlot(userAuth, existing.slotId);
    if (isAdminOrLead) {
      // A task list never moves to another slot
      const { slotId: _slotId, ...changes } = slotTaskDto;
      const updated = await SlotTaskModel.findByIdAndUpdate(
        slotTaskId,
        changes,
        { new: true },
      ).populate("taskByUser.user", SLOT_USER_SELECT);

      if (updated) io.to(updated.slotId.toString()).emit("slotUpdate", "refetch");
      

      return { code: 200, slotTask: updated };
    }


    // The same physical worker has one User record per role (persona), all
    // sharing a username. A task may belong to another persona than the one
    // currently authenticated, so allow any record with the same username.
    const personaIds = await getPersonaIds(userAuth);

    const requestedEntries = (slotTaskDto.taskByUser ?? []).filter(
      (u: any) =>
        personaIds.has(u.user?._id?.toString()) ||
        personaIds.has(u.user?.toString()) ||
        (userAuth.username && u.user?.username === userAuth.username),
    );

    if (requestedEntries.length === 0) {
      return { code: 403, msg: "Forbidden" };
    }

    const requestedTasks = requestedEntries.flatMap(
      (entry: any) => entry.tasks ?? [],
    );

    const hasNonCompletedChanges = requestedTasks.some(
      (t: any) =>
        Object.prototype.hasOwnProperty.call(t, "task") &&
        typeof t.task === "string" &&
        t.task.trim() !== "" &&
        t._id === undefined,
    );

    if (hasNonCompletedChanges) {
      return {
        code: 403,
        msg: "Forbidden: non-admin users can only toggle completed on their own tasks",
      };
    }


    const taskByUser = existing.taskByUser.map((entry: any) => {
      const entryUserId = entry.user?._id?.toString() ?? entry.user?.toString();
      if (!personaIds.has(entryUserId)) return entry;

      const updatedTasks = entry.tasks.map((task: any) => {
        const requested = requestedTasks.find(
          (t: any) => t._id?.toString?.() === task._id?.toString?.(),
        );
        return requested
          ? { ...task.toObject(), completed: requested.completed }
          : task;
      });

      return { ...entry.toObject(), tasks: updatedTasks };
    });

    existing.taskByUser = taskByUser as any;
    await existing.save();

    const updated = await SlotTaskModel.findById(slotTaskId).populate("taskByUser.user", SLOT_USER_SELECT);
    if (updated) io.to(updated.slotId.toString()).emit("slotUpdate", "refetch");
      

    if (!isAdminOrLead && updated) {
      const filteredTaskByUser = updated.taskByUser.filter(
        (entry: any) =>
          entry.user?._id?.toString() === userId ||
          entry.user?.toString() === userId ||
          (userAuth.username != null &&
            entry.user?.username === userAuth.username) ||
          personaIds.has(entry.user?._id?.toString()),
      );
      const filteredSlotTask = {
        ...updated.toObject(),
        taskByUser: filteredTaskByUser,
      };
      return { code: 200, slotTask: filteredSlotTask };
    }

    return { code: 200, slotTask: updated };
  } catch (err) {
    return { code: 500, msg: err };
  }
};

export const getAllSlotTasksByRange = async (
  filters: { teamId: string; startDate: string; endDate: string },
  userAuth: Express.User | undefined,
  socketId?: string,
) => {
  if (!filters?.teamId || !filters?.startDate || !filters?.endDate) {
    return { code: 400, msg: "Invalid request, missing teamId or dates" };
  }
  if (!userAuth) {
    return { code: 401, msg: "Unauthorized" };
  }

  try {
    const start = new Date(filters.startDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(filters.endDate);
    end.setHours(23, 59, 59, 999);

    const shifts = await ShiftModel.find({
      team: new mongoose.Types.ObjectId(filters.teamId),
    }).select("_id");

    const slots = await SlotModel.find({
      shift: { $in: shifts.map((s) => s._id) },
    }).select("_id");

    const slotIds = slots.map((s) => s._id);

    let allSlots = await SlotTaskModel.find({
      slotId: { $in: slotIds },
      date: { $gte: start, $lte: end },
    })
      .sort({ slotId: 1, _id: 1 }) // oldest first → cache keeps the newest last
      .populate("taskByUser.user", SLOT_USER_SELECT)
      .lean();

    // Readonly users only see their own tasks
    if (!(isTaskManagerRole(userAuth) && managesTeams(userAuth, [filters.teamId]))) {
      // The same physical worker exists as one User record per role (persona),
      // all sharing one username. Tasks may be under any persona's _id, so
      // allow every user record that shares this username.
      const allowedIds = await getPersonaIds(userAuth);
      allSlots = allSlots
        .map((slotTask: any) => {
          const taskByUser = slotTask.taskByUser.filter(
            (entry: any) =>
              entry.user?._id !== undefined
                ? allowedIds.has(entry.user._id.toString())
                : allowedIds.has(entry.user?.toString?.() ?? ""),
          );
          return { ...slotTask, taskByUser };
        })
        .filter((slotTask: any) => slotTask.taskByUser.length > 0);
    }
    if (socketId) {
      const io = getSocketInstance();
      const socket = io.sockets.sockets.get(socketId);
      if (socket) {
        allSlots.forEach((t: any) => socket.join(t.slotId.toString()));
      }
    }
    return { code: 200, slotTask: allSlots };
  } catch (err) {
    return { code: 500, msg: err };
  }
};

export const deleteSlotTask = async (
  slotTaskId: ObjectId,
  userAuth: Express.User | undefined,
) => {
  const slotTask = await SlotTaskModel.findById(slotTaskId);
  if (!slotTask) {
    return { code: 404, msg: "Slot Task not found" };
  }
  const shift = await findShiftOfSlot(slotTask.slotId);

  if (canAssignToShift(userAuth, shift)) {
    try {
      const deleted = await SlotTaskModel.findByIdAndDelete(slotTaskId);
      if (!deleted) {
        return { code: 404, msg: "Slot Task not found" };
      }

      const io = getSocketInstance();
      io.to(deleted.slotId.toString()).emit("slotUpdate", "refetch");

      return { code: 200, slotTask: deleted };
    } catch (err) {
      return { code: 500, msg: err };
    }
  } else {
    return { code: 403, msg: "Forbidden" };
  }
};

export const getAllSlotTasksByDay = async (
  filters: GetAllSlotsTaskFilters,
  userAuth: Express.User | undefined,
  socketId?: string,
) => {
  const { selectedDate, teamId } = filters;

  if (!teamId || !selectedDate) {
    return {
      code: 400,
      msg: "Invalid request, missing teamId or selectedDate",
    };
  }

  if (!userAuth) {
    return { code: 401, msg: "Unauthorized" };
  }

  try {
    const start = new Date(selectedDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(selectedDate);
    end.setHours(23, 59, 59, 999);

    const shifts = await ShiftModel.find({
      team: new mongoose.Types.ObjectId(teamId),
    }).select("_id");

    const slots = await SlotModel.find({
      shift: { $in: shifts.map((s) => s._id) },
      date: { $gte: start, $lte: end },
    }).select("_id");

    const slotIds = slots.map((s) => s._id);

    let allSlots = await SlotTaskModel.find({
      slotId: { $in: slotIds },
      date: { $gte: start, $lte: end },
    })
      .sort({ slotId: 1, _id: 1 }) // oldest first → cache keeps the newest last
      .populate("taskByUser.user", SLOT_USER_SELECT)
      .lean();

    // Regular users only see their own tasks
    if (!(isTaskManagerRole(userAuth) && managesTeams(userAuth, [teamId]))) {
      const userId = userAuth._id.toString();

      allSlots = allSlots
        .map((slotTask: any) => {
          const taskByUser = slotTask.taskByUser.filter(
            (entry: any) =>
              entry.user?._id?.toString() === userId ||
              entry.user?.toString() === userId,
          );
          return { ...slotTask, taskByUser };
        })
        .filter((slotTask: any) => slotTask.taskByUser.length > 0);
    }
    if (socketId) {
      const io = getSocketInstance();
      const socket = io.sockets.sockets.get(socketId);
      if (socket) {
        allSlots.forEach((t: any) => socket.join(t.slotId.toString()));
      }
    }
    return { code: 200, slotTask: allSlots };
  } catch (err) {
    return { code: 500, msg: err };
  }
};

// export const getUserSlotTasks = async (
//   date: string,
//   teamId: string,
//   userAuth: Express.User,
// ) => {
//   if (!userAuth) {
//     return { code: 401, msg: "Unauthorized" };
//   }

//   try {
//     const userId = userAuth._id.toString();
//     const isAdminOrLead =
//       userAuth.role === "admin" || userAuth.role === "teamLead";

//     const filter: any = {};

//     const start = new Date(date);
//     start.setHours(0, 0, 0, 0);
//     const end = new Date(date);
//     end.setHours(23, 59, 59, 999);
//     filter.date = { $gte: start, $lte: end };

//     if (teamId) {
//       const teamObjId = new mongoose.Types.ObjectId(teamId);

//       const shifts = await ShiftModel.find({ team: teamObjId }).select("_id");
//       const slots = await SlotModel.find({
//         shift: { $in: shifts.map((s) => s._id) },
//       }).select("_id");

//       filter.slotId = { $in: slots.map((s) => s._id) };
//     } else if (!isAdminOrLead) {
//       return { code: 400, msg: "Invalid request, missing teamId" };
//     }

//     if (!isAdminOrLead) {
//       filter.$or = [
//         { "taskByUser.user": userAuth._id },
//         { "taskByUser.user": userId },
//       ];
//     }

//     let slotTasks: any =
//       await SlotTaskModel.find(filter).populate("taskByUser.user");

//     if (!isAdminOrLead) {
//       slotTasks = slotTasks
//         .map((task: any) => {
//           const plain = task.toObject ? task.toObject() : task;
//           const filtered = plain.taskByUser.filter(
//             (entry: any) =>
//               entry.user?._id?.toString() === userId ||
//               entry.user?.toString() === userId,
//           );
//           return { ...plain, taskByUser: filtered };
//         })
//         .filter((task: any) => task.taskByUser.length > 0);
//     }

//     return { code: 200, slotTask: slotTasks };
//   } catch (err) {
//     return { code: 500, msg: err };
//   }
// };
// controller for electron
export const getSlotTasksByUser = async (
  users: mongoose.Types.ObjectId[],
  socketId: string,
) => {
  const toDay: Date = new Date();
  toDay.setDate(toDay.getDate() - 1);
  toDay.setUTCHours(21, 0, 0, 0);

  try {
    const slotTask: any = [];

    for (const user of users) {
      const temporaryArray: Array<any> = [];

      const resultOfSlotTask = await SlotTaskModel?.aggregate([
        { $match: { date: toDay } },
        {
          $lookup: {
            from: "slots",
            localField: "slotId",
            foreignField: "_id",
            as: "slotDetails",
          },
        },
        { $unwind: "$slotDetails" },
        {
          $lookup: {
            from: "shifts",
            localField: "slotDetails.shift",
            foreignField: "_id",
            as: "shiftDetails",
          },
        },
        { $unwind: "$shiftDetails" },
        { $match: { "shiftDetails.type": "shift" } },
        {
          $project: {
            _id: 1,
            taskByUser: {
              $filter: {
                input: "$taskByUser",
                as: "tb",
                cond: { $eq: ["$$tb.user", user] },
              },
            },
            shiftName: "$shiftDetails.title",
            startTime: "$shiftDetails.startTime",
            endTime: "$shiftDetails.endTime",
            globalTasks: "$slotDetails.globalTasks",
            teamLeadNote: "$slotDetails.teamLeadNote",
            slotId: "$slotDetails._id",
          },
        },
      ]);

      temporaryArray.push(...resultOfSlotTask);

      const resultFromSlot = await SlotModel?.aggregate([
        { $match: { date: toDay, users: user } },
        {
          $lookup: {
            from: "shifts",
            localField: "shift",
            foreignField: "_id",
            as: "shiftDetails",
          },
        },
        { $unwind: "$shiftDetails" },
        { $match: { "shiftDetails.type": "shift" } },
        {
          $project: {
            taskByUser: [],
            shiftName: "$shiftDetails.title",
            startTime: "$shiftDetails.startTime",
            endTime: "$shiftDetails.endTime",
            slotId: "$_id",
            globalTasks: 1,
            teamLeadNote: 1,
          },
        },
      ]);

      temporaryArray.push(...resultFromSlot);

      const filterArray: Array<any> = Object.values(
        temporaryArray.reduce((acc: any, item) => {
          if (!acc[item.shiftName]) acc[item.shiftName] = item;
          return acc;
        }, {}),
      );

      slotTask.push(...filterArray);
    }

    if (slotTask.length !== 0) {
      io = getSocketInstance();
      const socket = io.sockets.sockets.get(socketId);
      if (socket) {
        slotTask.map((slot: any) => {
          socket.join(slot.slotId.toString());
        });
      }
      return { code: 200, msg: slotTask };
    } else {
      // אין משימות למשתמש — מצב תקין, מחזירים רשימה ריקה במקום 404
      return { code: 200, msg: [] };
    }
  } catch (err) {
    console.error(err, "err in the controller in getSlotTasksByUser");
    return { code: 500, msg: "err in server" };
  }
};

export const updateSlotTaskElectron = async (
  slotTaskId: ObjectId,
  check: boolean,
  userAuth: Express.User | undefined,
) => {
  if (!userAuth) {
    return { code: 401, msg: "Unauthorized" };
  }

  try {
    const stored = await SlotTaskModel.findOne({
      "taskByUser.tasks._id": slotTaskId,
    }).lean();
    const taskOwner = stored?.taskByUser.find((entry) =>
      entry.tasks.some((task) => toId(task._id) === String(slotTaskId)),
    );
    if (!stored || !taskOwner) {
      return { code: 404, msg: "Slot Task not found" };
    }
    // Only the person the task belongs to, or whoever manages the task list
    const personaIds = await getPersonaIds(userAuth);
    if (
      !personaIds.has(toId(taskOwner.user)) &&
      !(await managesTasksOfSlot(userAuth, stored.slotId))
    ) {
      return { code: 403, msg: "Forbidden" };
    }

    const slotTask = await SlotTaskModel.findOneAndUpdate(
      { "taskByUser.tasks._id": slotTaskId },
      { $set: { "taskByUser.$[].tasks.$[task].completed": check } },
      { arrayFilters: [{ "task._id": slotTaskId }], new: true },
    );

    io = getSocketInstance();

    if (slotTask) {
      io.to(slotTask.slotId.toString()).emit("slotUpdate", "refetch");
    }

    if (!slotTask) {
      return { code: 404, msg: "Slot Task not found" };
    }

    return { code: 200, slotTask };
  } catch (err) {
    console.log(err);
    return { code: 500, msg: err };
  }
};
