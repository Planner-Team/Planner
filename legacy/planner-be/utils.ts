import AuthenticatedRequest from "./types/types";
import { User, UserModel } from "./models/user";
import { Shift, ShiftModel } from "./models/shift";
import { Slot, SlotModel } from "./models/slot";

import dayjs from "dayjs";

export const validateTimeFormat = (time: string) =>
  /^([01]\d|2[0-3]):([0-5]\d)$/.test(time);

export const changeToNextDay = (startDate: Date) => {
  let nextDay = new Date(startDate);
  nextDay.setDate(startDate.getDate() + 1);
  return nextDay;
};
export const changeToPastDay = (startDate: Date) => {
  let nextDay = new Date(startDate);
  nextDay.setDate(startDate.getDate() - 1);
  return nextDay;
};

export interface CustomRequestBody<T> extends AuthenticatedRequest {
  body: T;
}

const firstGroupStartDates = {
  // onceEveryThreeWeeks: "2024-09-06", //First week word for tlaton alef -- friday
  // onceEveryTwoWeeks: "2024-09-13", ////First week word for sevev alef -- friday
  onceEveryThreeWeeks: "2025-10-31", //First week word for tlaton alef -- friday
  onceEveryTwoWeeks: "2025-10-24", ////First week word for sevev alef -- friday
  everyweeks: "2024-09-06",
};

export const updateVacationSlot = async (
  user: Partial<User>,
  userId: string
) => {
  const date = new Date();
  if (user.teamViewPermissions) {
    let type: string = "";

    switch (user.vacationGroup) {
      case "onceEveryThreeWeeks":
        type = "יציאה לחופשה צהריים";
        break;
      case "onceEveryTwoWeeks":
        type = "יציאה לחופשה בוקר";
        break;
      case "everyweeks":
        type = "יציאה לחופשה ";
        break;
      default:
        console.log("Invalid type");
    }
    const exitwork = await ShiftModel.find({
      title: type,
      team: user.teamViewPermissions[0],
    });
    const firstVacationShiftId = await ShiftModel.find({
      title: "חופשה",
      team: user.teamViewPermissions[0],
    });
    const secondVacationShiftId = await ShiftModel.find({
      title: "חזרה מחופשה",
      team: user.teamViewPermissions[0],
    });

    await SlotModel.updateMany(
      { date: { $gte: date }, shift: exitwork },
      { $pull: { users: userId } }
    );

    await SlotModel.updateMany(
      { date: { $gte: date }, shift: firstVacationShiftId },
      { $pull: { users: userId } }
    );

    await SlotModel.updateMany(
      { date: { $gte: date }, shift: secondVacationShiftId },
      { $pull: { users: userId } }
    );

    await SlotModel.deleteMany({
      users: { $size: 0 },
      departmentResponsible: { $exists: false },
    });
  }
};

export const calculateVacationSlots = async (user: User) => {
  const slots: any[] = [];
  const today = dayjs();
  const endDate = today.add(3, "month");
  let type: string = "";
  switch (user.vacationGroup) {
    case "onceEveryThreeWeeks":
      type = "יציאה לחופשה צהריים";
      break;
    case "onceEveryTwoWeeks":
      type = "יציאה לחופשה בוקר";
      break;
    case "everyweeks":
      type = "יציאה לחופשה שבועית";
      break;
    default:
      console.log("Invalid type");
  }
  const exitwork = await ShiftModel.find({
    title: type,
    team: user.teamViewPermissions[0],
  });
  const firstVacationShiftId = await ShiftModel.find({
    title: "חופשה",
    team: user.teamViewPermissions[0],
  });
  const secondVacationShiftId = await ShiftModel.find({
    title: "חזרה מחופשה",
    team: user.teamViewPermissions[0],
  });
  let workDate = dayjs(firstGroupStartDates[user.vacationGroup]);

  let interval = 0;
  let vacationDays: number[] = [];
  let initialOffset = 0;

  if (user.vacationGroup === "onceEveryThreeWeeks") {
    workDate = workDate.add(user.vacationGroupIndex * 7, "day");
    interval = 21; // 3 weeks
    vacationDays = [3, 4, 5, 6]; // Thirsday, Friday, Saturday
  } else if (user.vacationGroup === "onceEveryTwoWeeks") {
    workDate = workDate.add(user.vacationGroupIndex * 7, "day");
    interval = 14; // 2 weeks
    vacationDays =
      user.vacationType === "fourDays" ? [2, 3, 4, 5, 6] : [3, 4, 5, 6];
  } else {
    interval = 7;
    vacationDays = [3, 4, 5];
  }
  initialOffset =
    user.vacationType === "fourDays" && user.vacationTypeVersion !== 2 ? 2 : 1; // מסלול

  let nextWeekWordStart = workDate;

  while (nextWeekWordStart.isBefore(endDate)) {
    for (let week = 1; week <= 2; week++) {
      let vacationStart = nextWeekWordStart.add(week * 7, "day");
      vacationDays.forEach((day, index) => {
        const vacationDate = vacationStart.add(
          day - vacationDays[initialOffset],
          "day"
        );
        if (vacationDate.isBefore(endDate) && vacationDate.isAfter(today)) {
          slots.push({
            date: vacationDate,
            users: user._id,
            team: user.teamViewPermissions[0],
            shift:
              index === 0
                ? exitwork
                : day !== 6
                  ? firstVacationShiftId
                  : secondVacationShiftId,
          });
        }
      });

      if (user.vacationGroup === "onceEveryTwoWeeks") {
        week++;
      }
    }
    nextWeekWordStart = nextWeekWordStart.add(interval, "day");
  }

  return slots;
};
