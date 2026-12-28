import mongoose, { Types } from "mongoose";
import { changeToNextDay, changeToPastDay } from "../utils";
import { Slot, SlotModel } from "../models/slot";
import { GetAllSlotsFilters } from "../routes/slots.routes";
import { Team } from "../models/team";
import { Shift, ShiftModel } from "../models/shift";
import { Server } from "socket.io";
import { getSocketInstance } from "../socket";
import { updateOrCreateSlot } from "../utils/vacation_auto_hagim";
import { findInactiveonCallUser } from "../utils/onCallSlotGuard";

let io: Server | null = null;

export interface SlotPopulated extends Omit<Slot, "users" | "team" | "shift"> {
  users: Express.User[];
  shift: Shift;
}

export const createSlot = async (
  slotDto: Slot,
  userAuth: Express.User | undefined,
  socketId: string
) => {
  if (Object.keys(slotDto).length === 0) {
    return { code: 400, msg: "Invalid request, missing team" };
  }
  if (typeof userAuth == "undefined") {
    return { code: 400, msg: "Invalid request, missing userAuth" };
  }
  const shift = await ShiftModel.findById(slotDto.shift).populate<{
    team: Team[];
  }>("team");
  if (
    userAuth.role == "admin" ||
    userAuth.role === "departmentLead" ||
    userAuth.role === "teamLead" ||
    userAuth.role === "departmentHead" ||
    ((userAuth.role === "taskAssigner" ||
      (userAuth.role === "readonly" &&
        shift?.team.some((team) => team.permitTaskAssign === true))) &&
      shift?.type === "chore")
  ) {
    try {
      const inactiveonCall = await findInactiveonCallUser(
        (slotDto.users as unknown[]) ?? [],
        slotDto.date
      );
      if (inactiveonCall) {
        return {
          code: 400,
          msg: `לא ניתן לשבץ את ${inactiveonCall} בתאריך זה מכיוון שהוא אינו פעיל`,
        };
      }
      const slot = new SlotModel(slotDto);
      // create room per slotId
      io = getSocketInstance();
      const socket = io.sockets.sockets.get(socketId);
      socket?.join(slot["_id"].toString());
      let savedSlot = await slot.save();
      io.emit("slotUpdate", "refetch");

      savedSlot = await savedSlot.populate([
        { path: "shift", populate: { path: "team" } },
        "users",
        "departmentResponsible",
      ]);
      const json = savedSlot.toJSON();

      return {
        code: 200,
        slot: json,
      };
      // return { code: 200, slot: (await slot.save()).toJSON() };
    } catch (err) {
      return { code: 500, msg: err };
    }
  } else {
    return { code: 403, msg: "Forbidden" };
  }
};

export const shabetzSlot = async (
  slotDto: Slot,
  userAuth: Express.User | undefined
) => {
  if (Object.keys(slotDto).length === 0) {
    return { code: 400, msg: "Invalid request, missing team" };
  }
  if (typeof userAuth == "undefined") {
    return { code: 400, msg: "Invalid request, missing userAuth" };
  }
  const shift = await ShiftModel.findById(slotDto.shift).populate<{
    team: Team[];
  }>("team");
  if (
    userAuth.role == "admin" ||
    userAuth.role === "departmentLead" ||
    userAuth.role === "teamLead" ||
    userAuth.role === "departmentHead" ||
    ((userAuth.role === "taskAssigner" ||
      (userAuth.role === "readonly" &&
        shift?.team.some((team) => team.permitTaskAssign === true))) &&
      shift?.type === "chore")
  ) {
    try {
      const inactiveonCall = await findInactiveonCallUser(
        [slotDto.users[0]] as unknown[],
        slotDto.date
      );
      if (inactiveonCall) {
        return {
          code: 400,
          msg: `לא ניתן לשבץ את ${inactiveonCall} בתאריך זה מכיוון שהוא אינו פעיל`,
        };
      }
      const savedSlot = await updateOrCreateSlot(
        slotDto.date,
        slotDto.users[0],
        null,
        slotDto.shift._id.toString(),
        true
      );
      const json = savedSlot.toJSON();
      // Broadcast like createSlot does — every client's socketRefetch keeps
      // their calendar/board in sync with this assignment
      io = getSocketInstance();
      io.emit("slotUpdate", "refetch");
      return {
        code: 200,
        slot: json,
      };
    } catch (err) {
      return { code: 500, msg: err };
    }
  } else {
    return { code: 403, msg: "Forbidden" };
  }
};

export const getAllSlots = async (
  filters: GetAllSlotsFilters,
  userAuth: Express.User | undefined,
  socketId: string
) => {
  const startTime = Date.now();

  const {
    teamIds,
    endDate,
    startDate,
    includeShiftTypes,
    includeUsernames,
    all,
  } = filters;

  // Timing: Validation des paramètres
  const validationTime = Date.now();
  if (teamIds?.length === 0 && userAuth?.role !== "admin") {
    return { code: 400, msg: "Invalid request, missing teamId" };
  }
  if (typeof userAuth == "undefined") {
    return { code: 400, msg: "Invalid request" };
  }

  const validationDuration = Date.now() - validationTime;

  try {
    const findTime = Date.now();

    let stDate = new Date(startDate);
    const filterObj = {
      date: {
        $gte: changeToPastDay(stDate),
        $lte: new Date(endDate),
      },
    };

    // Timing: Requête MongoDB
    // let allSlots1: any[] = await SlotModel.find(filterObj)
    //   .populate({
    //     path: "shift",
    //     populate: {
    //       path: "team",
    //     },
    //   })
    //   .populate("users");

    let allSlots = await SlotModel.aggregate([
      { $match: filterObj },
      {
        $lookup: {
          from: "shifts",
          localField: "shift",
          foreignField: "_id",
          as: "shift",
        },
      },
      { $unwind: { path: "$shift" } },
      {
        $lookup: {
          from: "teams",
          localField: "shift.team",
          foreignField: "_id",
          as: "shift.team",
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "users",
          foreignField: "_id",
          as: "users",
        },
      },
    ]);

    // Ne chargez que les champs dont vous avez besoin
    const projection = {
      date: 1,
      globalTasks: 1,
      shift: 1,
      users: 1,
    };

    // Timing: Requête MongoDB avec projection
    // // let s: any[] = await SlotModel.find(filterObj, projection)
    // //   .populate({
    // //     path: "shift",
    // //     select: {
    // //       team: 1,
    // //       type: 1,
    // //       startTime: 1,
    // //       endTime: 1,
    // //       title: 1,
    // //       notes: 1,
    // //       color: 1,
    // //       isOperational: 1,
    // //       scaleValue: 1,
    // //     },
    // //     populate: {
    // //       path: "team",
    // //       select: {
    // //         _id: 1,
    // //         name: 1,
    // //       },
    // //     },
    // //   })
    // //   .populate({
    // //     path: "users",
    // //     select: {
    // //       username: 1,
    // //       name: 1,
    // //       workId: 1,
    // //       isonCall: 1,
    // //       activeDates: 1,
    // //       profession: 1,
    // //       archive: 1,
    // //       teamViewPermissions: 1,
    // //     },
    // //   });

    const findDuration = Date.now() - findTime;

    // Timing: Filtrage des slots
    const filterTime = Date.now();
    if (!(all && userAuth.role === "admin")) {
      allSlots = allSlots.filter((slot) =>
        slot?.shift?.team.some((team) => teamIds.includes(team?._id.toString()))
      );
    }

    if (includeShiftTypes && includeShiftTypes.length > 0) {
      allSlots = allSlots.filter((slot) => {
        const shiftKey = slot.shift?.notes
          ? `${slot.shift?.title}-${slot.shift?.notes}`
          : slot.shift?.title;
        return (
          includeShiftTypes.includes(slot.shift?.type) ||
          includeShiftTypes.includes(shiftKey)
        );
      });
    }

    if (includeUsernames && includeUsernames?.length > 0) {
      allSlots = allSlots.filter(
        (slot) =>
          slot.shift?.nonRecurring === true ||
          slot.users.some((user) => includeUsernames.includes(user.username))
      );
    }
    const filterDuration = Date.now() - filterTime;

    // Timing: Gestion des sockets
    const socketTime = Date.now();
    io = getSocketInstance();
    const socket = io.sockets.sockets.get(socketId);
    if (socket) {
      allSlots.map((slot: SlotPopulated, index: number) => {
        socket.join(slot["_id"].toString());
      });
    }
    const socketDuration = Date.now() - socketTime;

    const totalDuration = Date.now() - startTime;
    return {
      code: 200,
      allSlots: allSlots,
      timings: {
        validation: validationDuration,
        find: findDuration,
        filter: filterDuration,
        socket: socketDuration,
        total: totalDuration,
      },
    };
  } catch (err) {
    return { code: 500, msg: err };
  }
};

export const getSlots = async (
  filters: GetAllSlotsFilters,
  userAuth: Express.User | undefined
) => {
  const { endDate, startDate, includeShiftTypes, includeUsernames } = filters;

  if (typeof userAuth == "undefined") {
    return { code: 400, msg: "Invalid request" };
  } else {
    try {
      let stDate = new Date(startDate);
      const filterObj = {
        date: {
          $gte: changeToPastDay(stDate),
          $lte: new Date(endDate),
        },
      };

      let allSlots: SlotPopulated[] = (
        await SlotModel.find(filterObj)
          .populate("users")
          .populate("departmentResponsible")
          .populate({ path: "shift", populate: { path: "team" } })
      ).map((i) => i.toJSON());

      if (includeShiftTypes && includeShiftTypes.length > 0) {
        allSlots = allSlots.filter((slot) => {
          const shiftKey = slot.shift?.notes
            ? `${slot.shift?.title}-${slot.shift?.notes}`
            : slot.shift?.title;
          return (
            includeShiftTypes.includes(slot.shift?.type) ||
            includeShiftTypes.includes(shiftKey)
          );
        });
      }
      if (includeUsernames && includeUsernames?.length > 0) {
        allSlots = allSlots.filter(
          (slot) =>
            slot.shift?.nonRecurring === true ||
            slot.users.some((user) => includeUsernames.includes(user.username))
        );
      }

      return { code: 200, allSlots: allSlots };
    } catch (err) {
      console.log(err);
      return { code: 500, msg: err };
    }
  }
};

export const updateSlot = async (
  slotId: mongoose.Types.ObjectId,
  slot: Partial<Slot>,
  userAuth: Express.User | undefined
) => {
  try {
    if (slotId === null || slotId === undefined) {
      return { code: 400, msg: "Invalid request, missing slotId" };
    }
    if (Object.keys(slot).length === 0) {
      return { code: 400, msg: "Invalid request, missing team" };
    }
    if (typeof userAuth == "undefined") {
      return { code: 400, msg: "Invalid request" };
    }
    const shift = await ShiftModel.findById(slot.shift).populate<{
      team: Team[];
    }>("team");

    if (
      userAuth.role == "admin" ||
      userAuth.role === "departmentLead" ||
      userAuth.role === "teamLead" ||
      userAuth.role === "departmentHead" ||
      ((userAuth.role === "taskAssigner" || (userAuth.role === "readonly" && shift?.team.some((team) => team.permitTaskAssign === true))) && shift?.type === "chore")
    ) {
      // When the update changes the users, validate them against the slot's
      // date (the new date if provided, otherwise the current slot's date)
      if (slot.users) {
        let effectiveDate = slot.date;
        if (!effectiveDate) {
          const existingSlot = await SlotModel.findById(slotId).exec();
          effectiveDate = existingSlot?.date;
        }
        const inactiveonCall = await findInactiveonCallUser(
          (slot.users as unknown[]) ?? [],
          effectiveDate
        );
        if (inactiveonCall) {
          return {
            code: 400,
            msg: `לא ניתן לשבץ את ${inactiveonCall} בתאריך זה מכיוון שהוא אינו פעיל`,
          };
        }
      }
      const updateSlot = (
        await SlotModel.findByIdAndUpdate(slotId, slot, {
          new: true,
          runValidators: true,
        }).populate("users")
      )?.toJSON();
      // update with socket all user
      io = getSocketInstance();
      if (updateSlot) {
        io.to(updateSlot["_id"].toString()).emit("slotUpdate", "refetch");
      }

      return {
        code: 200,
        updateSlot: updateSlot,
      };
    } else return { code: 403, msg: "Forbidden" };
  } catch (err) {
    return { code: 500, msg: err };
  }
};

//electron controllers to update global
export const updateElectronSlot = async (
  globalTaskId: mongoose.Types.ObjectId,
  checkOrNot: boolean,
  userAuth: Express.User | undefined
) => {
  try {
    if (globalTaskId === null || globalTaskId === undefined) {
      return { code: 400, msg: "Invalid request, missing slotId" };
    }
    if (checkOrNot === null || checkOrNot === undefined) {
      return { code: 400, msg: "Invalid request, missing teamId" };
    }
    if (typeof userAuth == "undefined") {
      return { code: 400, msg: "Invalid request" };
    }
    const slot = await SlotModel.findOneAndUpdate(
      { "globalTasks._id": globalTaskId },
      { $set: { "globalTasks.$[element].completed": checkOrNot } },
      {
        arrayFilters: [{ "element._id": globalTaskId }],
        new: true,
      }
    );

    io = getSocketInstance();
    if (slot) {
      io.to(slot["_id"].toString()).emit("slotUpdate", "refetch");
    }

    return { code: 200, updateSlot: slot };
  } catch (err) {
    console.log(err);

    return { code: 500, msg: err };
  }
};

export const deleteSlot = async (
  slotId: string,
  userAuth: Express.User | undefined
) => {
  try {
    if (slotId === "" || slotId === undefined) {
      return { code: 400, msg: "Invalid request, missing teamId" };
    }
    if (typeof userAuth == "undefined") {
      return { code: 400, msg: "Invalid request" };
    }
    const slot = await SlotModel.findById(slotId).exec();
    const shift = await ShiftModel.findById(slot?.shift).populate<{
      team: Team[];
    }>("team");
    if (
      userAuth.role == "admin" ||
      userAuth.role === "departmentLead" ||
      userAuth.role === "teamLead" ||
      userAuth.role === "departmentHead" ||
      ((userAuth.role === "taskAssigner" ||
        (userAuth.role === "readonly" &&
          shift?.team.some((team) => team.permitTaskAssign === true))) &&
        shift?.type === "chore")
    ) {
      const deletedSlot = await SlotModel.findByIdAndDelete(slotId);

      //To get the room and forcefully delete all users form the room so its will close automatically

      io = getSocketInstance();

      if (deletedSlot) {
        io.to(deletedSlot?._id.toString()).emit("slotUpdate", "refetch");
        const room = io.sockets.adapter.rooms.get(deletedSlot?._id.toString());
        if (room) {
          for (const socketId of room) {
            const socket = io.sockets.sockets.get(socketId);

            if (socket) {
              socket.leave(deletedSlot?._id.toString());
            }
          }
        }
      }
      return {
        code: 200,
        msg: "Delete succeed",
      };
    } else return { code: 403, msg: "Forbidden" };
  } catch (err) {
    return { code: 500, msg: err };
  }
};
