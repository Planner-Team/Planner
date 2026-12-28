import mongoose, { Types } from "mongoose";
import { TeamModel } from "../models/team";
import { ShiftModel } from "../models/shift";
const connect = async () => {
  try {
    mongoose.connect("mongodb://localhost:27017/planner");
    console.log("connect");
  } catch (error) {
    console.log("no-connect");
  }
};
async function updateTeam() {
  await connect();

  try {
    const teams = await TeamModel.find({ section: "אזור ראשי" });

    for (const team of teams) {
      const shift = new ShiftModel({
        title: "תורנות לילה",
        type: "shift",
        color: "gray",
        startTime: "00:01",
        endTime: "08:00",
        isFullDay: false,
        isActive: true,
        nonRecurring: false,
        isDepartment: false,
        blocked: true,
        archives: false,
        team: team._id,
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
        scaleValue: 40,
      });
      await shift.save();
    }
    console.log(`Mise à jour de ${teams.length} équipes`);
  } catch (error) {
    console.error("Erreur lors de la mise à jour :", error);
  }
}

updateTeam();
