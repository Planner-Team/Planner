import mongoose from "mongoose";
import { Shift, ShiftModel } from "../models/shift";
import { SlotModel } from "../models/slot";
import ExcelJS, { Row } from "exceljs";

export const createShift = async (
  shiftDto: Shift,
  userAuth: Express.User | undefined,
  teamId: mongoose.Types.ObjectId
) => {
  try {
    if (Object.keys(shiftDto).length === 0) {
      return { code: 400, msg: "Invalid request, missing team" };
    }
    if (typeof userAuth == "undefined") {
      return { code: 400, msg: "Invalid request, missing userAuth" };
    } else if (
      userAuth.role == "admin" ||
      ((userAuth.role === "departmentLead" ||
        userAuth.role === "teamLead" || userAuth.role === 'departmentHead') &&
        userAuth.teamViewPermissions.includes(
          shiftDto.team[0] ?? mongoose.Types.ObjectId.createFromHexString("ok")
        ))
    ) {
      if (
        userAuth.role === "departmentLead" &&
        shiftDto.isDepartment === true
      ) {
        const teams = userAuth.teamViewPermissions;
        const newShift: any = new ShiftModel({ ...shiftDto, team: teams });
        return { code: 200, shift: (await newShift.save()).toJSON() };
      } else {
        const shift = new ShiftModel(shiftDto);
        return { code: 200, shift: (await shift.save()).toJSON() };
      }
    } else return { code: 403, msg: "Forbidden" };
  } catch (err) {
    return { code: 500, msg: err };
  }
};

export const getAllShiftsForTeam = async (
  teamId: mongoose.Types.ObjectId,
  userAuth: Express.User | undefined
) => {
  try {
    if (teamId === null || teamId === undefined) {
      return { code: 400, msg: "Invalid request, missing teamId" };
    }
    if (typeof userAuth == "undefined") {
      return { code: 400, msg: "Invalid request" };
    } else if (
      userAuth.role == "admin" ||
      userAuth.teamViewPermissions.includes(teamId)
    ) {
      return {
        code: 200,
        allShifts: await ShiftModel.find({
          team: { $in: [teamId] },
        }).populate("team"),
      };
    } else return { code: 403, msg: "Forbidden" };
  } catch (err) {
    return { code: 500, msg: err };
  }
};

export const getAllShiftsForTable = async (
  userAuth: Express.User | undefined,
  teams: mongoose.Types.ObjectId[]
) => {
  try {
    if (teams === null || teams === undefined) {
      return { code: 400, msg: "Invalid request, missing teamId" };
    }
    if (typeof userAuth == "undefined") {
      return { code: 400, msg: "Invalid request" };
    } else if (
      userAuth.role == "admin" ||
      userAuth.teamViewPermissions.includes(teams[0])
    ) {
      const shiftsForTeam = await Promise.all(
        teams.map(async (team: mongoose.Types.ObjectId) => {
          const shifts = await ShiftModel.find({
            type: "shift",
            archives: false,
            team: { $in: [team] },
          }).populate("team");
          return shifts;
        })
      );

      return {
        code: 200,
        allShifts: shiftsForTeam,
      };
    } else return { code: 403, msg: "Forbidden" };
  } catch (err) {
    return { code: 500, msg: err };
  }
};
export const getAllShiftsForsection = async (
  userAuth: Express.User | undefined
) => {
  try {
    if (typeof userAuth == "undefined") {
      return { code: 400, msg: "Invalid request" };
    } else {
      return {
        code: 200,
        allShifts: await ShiftModel.find({
          section: userAuth.section,
          title: { $ne: "תורנות לילה" },
          issection: true,
        }),
      };
    }
  } catch (err) {
    return { code: 500, msg: err };
  }
};
export const updateShift = async (
  shiftId: string,
  shiftDto: Partial<Shift>,
  userAuth: Express.User | undefined,
  toArchive: boolean
) => {
  try {
    if (shiftId === "" || shiftId === undefined) {
      return { code: 400, msg: "Invalid request, missing shiftId" };
    }
    if (shiftDto.team === null || shiftDto.team === undefined) {
      return { code: 400, msg: "Invalid request, missing teamId" };
    }
    if (Object.keys(shiftDto).length === 0) {
      return { code: 400, msg: "Invalid request, missing team" };
    }
    const teamId = typeof shiftDto.team[0] === 'string'
      ? shiftDto.team[0]
      : shiftDto.team[0]?._id
    if (typeof userAuth == "undefined") {
      return { code: 400, msg: "Invalid request" };
    } else if (
      userAuth.role == "admin" ||
      ((userAuth.role === "departmentLead" ||
        userAuth.role === "teamLead" || userAuth.role === 'departmentHead') &&
        userAuth.teamViewPermissions.includes(teamId))
    ) {
      //לשנות כי זה לא טוב
      if (!shiftDto.archives) {
        let allDocuments = await ShiftModel.find({
          prioritization: { $exists: true, $ne: -1 },
          archives: false,
          type: "shift",
          nonRecurring: false,
          team: shiftDto.team,
        });
        if (
          !toArchive &&
          !shiftDto.isActive &&
          !shiftDto.nonRecurring &&
          shiftDto.type === "shift"
        ) {
          shiftDto.isActive = true;
          shiftDto.prioritization = allDocuments.length + 1;
        }
        const shift = (
          await ShiftModel.findByIdAndUpdate(shiftId, shiftDto, {
            new: true,
            runValidators: true,
          })
        )?.toJSON();
        if (shiftDto.archives || !shiftDto.isActive) {
          await SlotModel.deleteMany({
            shift: shiftId,
            date: { $gte: new Date() },
          });
        }
        return {
          code: 200,
          shift: shift,
        };
      } else {
        let placeInPriority;
        if (
          toArchive &&
          shiftDto.isActive &&
          !shiftDto.nonRecurring &&
          shiftDto.type === "shift"
        ) {
          placeInPriority = shiftDto?.prioritization;
          shiftDto.isActive = false;
          shiftDto.isOperational = false;
          shiftDto.prioritization = -1;
          shiftDto.dailyTasks = [];

          await ShiftModel.updateMany(
            {
              prioritization: { $gte: placeInPriority ?? null },
              archives: false,
              team: shiftDto.team,
              type: shiftDto.type,
              nonRecurring: false,
            },
            { $inc: { prioritization: -1 } }
          );
        }
        const shift = (
          await ShiftModel.findByIdAndUpdate(shiftId, shiftDto, {
            new: true,
            runValidators: true,
          })
        )?.toJSON();
        if (
          (shiftDto.archives || !shiftDto.isActive) &&
          !shiftDto?.nonRecurring
        ) {
          await SlotModel.deleteMany({
            shift: shiftId,
            date: { $gte: new Date() },
          });
        }

        return {
          code: 200,
          shift: shift,
        };
      }
    } else return { code: 403, msg: "Forbidden" };
  } catch (err) {
    return { code: 500, msg: err };
  }
};

export const updateShiftPrioritization = async (
  shiftsDto: Partial<Shift>[],
  userAuth: Express.User | undefined
) => {
  try {
    if (Object.keys(shiftsDto).length === 0) {
      return { code: 400, msg: "Invalid request, missing team" };
    }
    if (typeof userAuth == "undefined") {
      return { code: 400, msg: "Invalid request" };
    } else if (
      userAuth.role == "admin" ||
      userAuth.role === "departmentLead" ||
      userAuth.role === "teamLead" || userAuth.role === 'departmentHead'
    ) {
      const promises = shiftsDto.map(async (shift) => {
        const updatedShift = await ShiftModel.findByIdAndUpdate(
          shift._id,
          shift,
          {
            new: true,
            runValidators: true,
          }
        );
        if (shift.archives || !shift.isActive) {
          await SlotModel.deleteMany({
            shift: shift._id,
            date: { $gte: new Date() },
          });
        }
        return updatedShift;
      });
      const updatedShifts = await Promise.all(promises);
      return {
        code: 200,
        shifts: updatedShifts,
      };
    } else return { code: 403, msg: "Forbidden" };
  } catch (err) {
    console.log(err);
    return { code: 500, msg: err };
  }
};

export const updateDailyTasks = async (
  shiftId: string,
  dailyTasks: Shift["dailyTasks"],
  userAuth: Express.User | undefined
) => {
  try {
    if (typeof userAuth == "undefined") {
      return { code: 400, msg: "Invalid request" };
    } else if (
      userAuth.role == "admin" ||
      userAuth.role === "departmentLead" ||
      userAuth.role === "teamLead"
    ) {
      const updatedShift = await ShiftModel.updateOne(
        { _id: shiftId },
        { $set: { dailyTasks } }
      );
      return {
        code: 200,
        shift: updatedShift,
      };
    } else return { code: 403, msg: "Forbidden" };
  } catch (error) {
    console.error("ERROR", error);
    return { code: 500, msg: error };
  }
};

export const deleteShift = async (
  shiftId: string,
  userAuth: Express.User | undefined
) => {
  try {
    if (shiftId === "" || shiftId == "undefined") {
      return { code: 400, msg: "Invalid request, missing teamId" };
    }
    if (typeof userAuth == "undefined") {
      return { code: 400, msg: "Invalid request" };
    } else if (userAuth.role === "admin") {
      let deletedShift = await ShiftModel.findByIdAndDelete(shiftId);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      await SlotModel.deleteMany({ shift: shiftId, date: { $gt: today } });
      if (deletedShift?.team) {
        await ShiftModel.updateMany(
          {
            team: deletedShift.team[0]._id,
            type: deletedShift.type,
            nonRecurring: false,
            isDepartment: false,
            prioritization: { $gte: deletedShift?.prioritization },
            archives: false,
          },
          { $inc: { prioritization: -1 } }
        );
        return { code: 200, msg: "Delete succeed" };
      } else return { code: 400, msg: "Problem in delete shift" };
    } else return { code: 403, msg: "Forbidden" };
  } catch (err) {
    return { code: 500, msg: err };
  }
};
export const updateSlotByTask = async (
  shiftId: string,
  userAuth: Express.User | undefined,
  dailyTasks: Shift["dailyTasks"]
) => {
  try {
    if (shiftId === "" || shiftId == "undefined") {
      return { code: 400, msg: "Invalid request, missing teamId" };
    }
    if (typeof userAuth == "undefined") {
      return { code: 400, msg: "Invalid request" };
    }
    if (typeof userAuth == "undefined") {
      return { code: 400, msg: "Invalid request" };
    } else if (
      userAuth.role == "admin" ||
      userAuth.role === "departmentLead" ||
      userAuth.role === "teamLead" || userAuth.role === 'departmentHead'
    ) {
      const currentDate = new Date();
      const slots = await SlotModel.find({
        shift: shiftId,
        date: { $gte: currentDate.setHours(0, 0, 0, 0) },
      });
      if (!slots || slots.length === 0) {
        return { code: 404, msg: "No slots found" };
      }
      for (const slot of slots) {
        const slotDate = new Date(slot.date);
        // make the date of slut to day in week-2024-09-01T00:00:00.000Z=>> "sunday"and equalto day Task
        const dayOfWeek = slotDate
          .toLocaleString("en-us", { weekday: "long" })
          .toLowerCase();
        const dailyTask = dailyTasks.find(
          (task) => task.day.toLowerCase() === dayOfWeek
        );
        if (dailyTask) {
          await SlotModel.updateOne(
            { _id: slot._id },
            {
              $set: {
                globalTasks: dailyTask.tasks.map((task) => ({
                  task,
                  completed: false,
                })),
              },
            }
          );
        }
      }
      return { code: 200, msg: "Updated slots successfully" };
    } else {
      return { code: 401, msg: "Unauthorized" };
    }
  } catch (err) {
    return { code: 500, msg: err };
  }
};
function getVert(ligne: number) {
  let couleurVertDework = "#00D252";
  let vertwork = couleurVertDework.slice(1, 3);
  let valeurVert = parseInt(vertwork, 16) + (ligne - 1) * 5 + 100;
  valeurVert = Math.min(valeurVert, 255);
  let chaineVert = valeurVert.toString(16).padStart(2, "0");
  return couleurVertDework.slice(0, 3) + chaineVert + "00";
}

export const addDefaultChores = async (teamId: string) => {
  if (teamId !== "-1") {
    let workbook = new ExcelJS.Workbook();

    workbook.xlsx
      .readFile("../planner-be/chores.xlsx")
      .then(async function () {
        let worksheet = await workbook.getWorksheet("Sheet1");
        let title: string;
        let notes: string;
        let startTime: string;
        let endTime: string;
        let isFullDay: boolean = false;
        let color = "#00D252";
        if (worksheet)
          // Get the first worksheet
          worksheet.eachRow(async function (row: Row, rowNumber) {
            isFullDay = false;
            color = getVert(rowNumber);
            if (row.hasValues) {
              row.eachCell((cell, index) => {
                if (index === 1) title = cell.text;
                if (index === 2) notes = cell.text;
                if (index === 3 && row.findCell(2)?.text !== "מתחילת היום") {
                  startTime = cell.text.split("-")[0].replace("-", "");
                  endTime = cell.text.split("-")[1];
                }
                if (index === 4) color = "#" + cell.text;

                if (
                  row.findCell(index)?.text === "מתחילת היום" &&
                  index === 2
                ) {
                  let hours = row.findCell(index + 1)?.text.split(":")[0];
                  if (hours) {
                    isFullDay = true;
                    startTime = "15:01";
                    endTime = "15:00";
                  }
                } else if (cell.text === "כל היום" && index === 3) {
                  isFullDay = true;
                  startTime = "00:01";
                  endTime = "23:59";
                }
              });
            }
            const chore = new ShiftModel({
              title: title,
              type: "chore",
              color: color,
              startTime: startTime,
              endTime: endTime,
              isFullDay: isFullDay,
              notes: notes,
              isActive: true,
              archives: true,
              team: teamId,
            });
            chore.save();
          });
      })
      .catch(function (err) {
        console.log(err);
      });
  } else {
    console.log("pas marche");
  }
};

export const addDefaultAbscence = async (teamId: string) => {
  if (teamId !== "-1") {
    let workbook = new ExcelJS.Workbook();

    workbook.xlsx
      .readFile("../planner-be/absences.xlsx")
      .then(function () {
        let worksheet = workbook.getWorksheet("Sheet1");
        let title: string;
        let notes: string;
        let startTime: string;
        let endTime: string;
        let isFullDay: boolean = false;
        let color = "#00D252";
        if (worksheet)
          // Get the first worksheet
          worksheet.eachRow(async function (row: Row, rowNumber) {
            isFullDay = false;
            if (row.hasValues) {
              row.eachCell((cell, index) => {
                if (index === 1) title = cell.text;
                if (index === 2) notes = cell.text;
                if (index === 3 && row.findCell(2)?.text !== "מתחילת היום") {
                  startTime = cell.text.split("-")[0].replace("-", "");
                  endTime = cell.text.split("-")[1];
                }
                if (index === 4) color = "#" + cell.text;
                if (
                  row.findCell(index)?.text === "מתחילת היום" &&
                  index === 2
                ) {
                  let hours = row.findCell(index + 1)?.text.split(":")[0];
                  if (hours) {
                    isFullDay = true;
                    startTime = "15:01";
                    endTime = "15:00";
                  }
                } else if (cell.text === "כל היום" && index === 3) {
                  isFullDay = true;
                  startTime = "00:01";
                  endTime = "23:59";
                }
              });
            }
            const absence = new ShiftModel({
              title: title,
              type: "absence",
              color: color,
              startTime: startTime,
              endTime: endTime,
              isFullDay: isFullDay,
              notes: notes,
              isActive: true,
              blocked: true,
              archives: false,
              team: teamId,
            });
            absence.save();
          });
      })
      .catch(function (err) {
        console.log(err);
      });
  } else {
    console.log("pas marche");
  }
};

export const addDefaultShift = async (teamId: string) => {
  if (teamId !== "-1") {
    const shift = new ShiftModel({
      title: "תורנות לילה",
      type: "shift",
      color: "gray",
      startTime: "00:01",
      endTime: "08:00",
      isFullDay: false,
      isActive: true,
      isDepartment: false,
      nonRecurring: false,
      blocked: true,
      archives: false,
      team: teamId,
      section: "אזור ראשי",
      issection: true,
      daysOfWeek: [
        "sunday",
        "monday",
        "tuesday",
        "wednesday",
        "thursday",
        "friday",
        "saturday",
      ],
      prioritization: 40,
      staffing: 0,
    });
    shift.save();
  } else {
    console.log("pas marche");
  }
};