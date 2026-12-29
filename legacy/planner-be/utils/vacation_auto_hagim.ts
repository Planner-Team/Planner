import { Types } from "mongoose";
import { TeamModel } from "../models/team";
import { SlotModel } from "../models/slot";
import { ShiftModel } from "../models/shift";
import { SLOT_USER_SELECT } from "./slotUsers";

const generateTextVacationCollumn = (user: any) => {
  let type: string = "";

  switch (user.vacationGroup) {
    case "onceEveryThreeWeeks":
      if (user.vacationGroupIndex === 0) {
        type = "T1";
      } else if (user.vacationGroupIndex === 1) {
        type = "T2";
      } else {
        type = "T3";
      }
      break;
    case "onceEveryTwoWeeks":
      if (user.vacationGroupIndex === 0) {
        type = "S1";
      } else {
        type = "S2";
      }
      break;
    case "everyweeks":
      break;
    default:
      console.log("Invalid type");
  }

  return type;
};

async function updateVacationsByTeam(teamId: Types.ObjectId) {
  try {
    const team: any = await TeamModel.findById({ _id: teamId }).populate(
      "members"
    );
    const firstVacationShiftId: any = await ShiftModel.findOne({
      title: "חופשה",
      team: teamId,
    });

    const secondVacationShiftId = await ShiftModel.findOne({
      title: "חזרה מחופשה",
      team: teamId,
    });

    const third = await ShiftModel.findOne({
      title: "יציאה לחופשה צהריים",
      team: teamId,
    });
    const fourth: any = await ShiftModel.findOne({
      title: "יציאה לחופשה בוקר",
      team: teamId,
    });
    const fifth = await ShiftModel.findOne({
      title: "יציאה לחופשה שבועית",
      team: teamId,
    });

    const shiftIds = [
      secondVacationShiftId?._id,
      third?._id,
      fourth._id,
      fifth?._id,
    ];
    const startDate = new Date("2025-09-21");
    const endDate = new Date("2025-10-18");
    const result = await SlotModel.deleteMany({
      shift: { $in: shiftIds },
      date: {
        $gte: startDate,
        $lte: endDate,
      },
    });

    console.log(`Slots deleted : ${result.deletedCount}`);

    const bokers: Date[] = [
      new Date(new Date().getFullYear(), 8, 22),
      new Date(new Date().getFullYear(), 9, 1),
      new Date(new Date().getFullYear(), 9, 6),
    ];
    const vacationDates: Record<string, Date[]> = {
      S1: getSevevAleph(),
      S2: getSevevBet(),
      T1: getTlatonAleph(),
      T2: getTlatonBet(),
      T3: getTlatonGimel(),
    };

    for (const user of team.members) {
      if (
        user.vacationGroup &&
        !user.isonCall &&
        !user.isManager &&
        user.active &&
        !user.archive[0].state
      ) {
        const vacationType = generateTextVacationCollumn(user);
        const datesForType = vacationDates[vacationType] || [];

        for (const date of datesForType) {
          if (bokers.some((boker) => boker.getTime() === date.getTime())) {
            await updateOrCreateSlot(date, user._id, teamId, fourth._id);
          } else {
            await updateOrCreateSlot(
              date,
              user._id,
              teamId,
              firstVacationShiftId._id
            );
          }
        }
      }
    }

    console.log(`Update vacation of team ${teamId} done`);
    return { code: 200, msg: "update vacation done" };
  } catch (error) {
    console.error("Error in update:", error);
    return { code: 500, msg: `update vacance failed: ${error}` };
  }
}

function getSevevAleph(): Date[] {
  return [
    new Date(new Date().getFullYear(), 9, 1),
    new Date(new Date().getFullYear(), 9, 2),
    new Date(new Date().getFullYear(), 9, 3),
    new Date(new Date().getFullYear(), 9, 4),
    new Date(new Date().getFullYear(), 9, 6),
    new Date(new Date().getFullYear(), 9, 7),
    new Date(new Date().getFullYear(), 9, 16),
    new Date(new Date().getFullYear(), 9, 17),
    new Date(new Date().getFullYear(), 9, 18),
  ];
}

function getSevevBet(): Date[] {
  return [
    new Date(new Date().getFullYear(), 8, 22),
    new Date(new Date().getFullYear(), 8, 23),
    new Date(new Date().getFullYear(), 8, 24),
    new Date(new Date().getFullYear(), 8, 25),
    new Date(new Date().getFullYear(), 8, 26),
    new Date(new Date().getFullYear(), 8, 27),
    new Date(new Date().getFullYear(), 9, 9),
    new Date(new Date().getFullYear(), 9, 10),
    new Date(new Date().getFullYear(), 9, 11),
    new Date(new Date().getFullYear(), 9, 13),
    new Date(new Date().getFullYear(), 9, 14),
  ];
}

function getTlatonAleph(): Date[] {
  return [
    new Date(new Date().getFullYear(), 8, 22),
    new Date(new Date().getFullYear(), 8, 23),
    new Date(new Date().getFullYear(), 8, 24),
    new Date(new Date().getFullYear(), 8, 25),
    new Date(new Date().getFullYear(), 8, 26),
    new Date(new Date().getFullYear(), 8, 27),
    new Date(new Date().getFullYear(), 9, 1),
    new Date(new Date().getFullYear(), 9, 2),
    new Date(new Date().getFullYear(), 9, 3),
    new Date(new Date().getFullYear(), 9, 4),
    new Date(new Date().getFullYear(), 9, 13),
    new Date(new Date().getFullYear(), 9, 14),
    new Date(new Date().getFullYear(), 9, 16),
    new Date(new Date().getFullYear(), 9, 17),
    new Date(new Date().getFullYear(), 9, 18),
  ];
}

function getTlatonBet(): Date[] {
  return [
    new Date(new Date().getFullYear(), 9, 1),
    new Date(new Date().getFullYear(), 9, 2),
    new Date(new Date().getFullYear(), 9, 3),
    new Date(new Date().getFullYear(), 9, 4),
    new Date(new Date().getFullYear(), 9, 6),
    new Date(new Date().getFullYear(), 9, 7),
    new Date(new Date().getFullYear(), 9, 9),
    new Date(new Date().getFullYear(), 9, 10),
    new Date(new Date().getFullYear(), 9, 11),
    new Date(new Date().getFullYear(), 9, 13),
    new Date(new Date().getFullYear(), 9, 14),
  ];
}

function getTlatonGimel(): Date[] {
  return [
    new Date(new Date().getFullYear(), 8, 22),
    new Date(new Date().getFullYear(), 8, 23),
    new Date(new Date().getFullYear(), 8, 24),
    new Date(new Date().getFullYear(), 8, 25),
    new Date(new Date().getFullYear(), 8, 26),
    new Date(new Date().getFullYear(), 8, 27),
    new Date(new Date().getFullYear(), 9, 6),
    new Date(new Date().getFullYear(), 9, 7),
    new Date(new Date().getFullYear(), 9, 9),
    new Date(new Date().getFullYear(), 9, 10),
    new Date(new Date().getFullYear(), 9, 11),
    new Date(new Date().getFullYear(), 9, 16),
    new Date(new Date().getFullYear(), 9, 17),
    new Date(new Date().getFullYear(), 9, 18),
  ];
}

async function updateOrCreateSlot(
  date: Date,
  userId: Types.ObjectId,
  teamId: Types.ObjectId|null,
  shiftId: string,
  returnSlot?:boolean
): Promise<any> {
  try {
    const existingSlot = await SlotModel.findOne({
      date: date,
      shift: shiftId,
    });

    if (existingSlot) {
      if (!existingSlot.users.includes(userId)) {
        existingSlot.users.push(userId);
        const slot = await existingSlot.save();
        if (returnSlot) {
          return slot.populate(["shift", { path: "users", select: SLOT_USER_SELECT }])
        }
        console.log(
          `User ${userId} added to the slot in date: ${date.toDateString()}`
        );
      }
    } else {
      const newSlot = new SlotModel({
        date,
        shift: shiftId,
        users: [userId],
      });
      const slot = await newSlot.save();
      if (returnSlot) {
        return slot.populate(["shift", { path: "users", select: SLOT_USER_SELECT }])
      }
      console.log(
        `New slot created at ${date.toDateString()} with user ${userId}`
      );
    }
  } catch (error) {
    console.error(`Error update in date: ${date}:`, error);
    throw error;
  }
}

export {
  updateVacationsByTeam,
  updateOrCreateSlot,
  getSevevAleph,
  getSevevBet,
  getTlatonAleph,
  getTlatonBet,
  getTlatonGimel,
};
