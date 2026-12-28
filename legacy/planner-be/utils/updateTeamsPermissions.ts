import mongoose, { Types } from "mongoose";
import { TeamModel } from "../models/team";
import { ShiftModel } from "../models/shift";
import { UserModel } from "../models/user";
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
    const teamsId = teams.map((t) => t._id);

    await UserModel.updateMany(
      {
        role: "departmentHead",
        section: "אזור ראשי",
      },
      { teamViewPermissions: teamsId }
    );

    console.log(`Mise à jour de ${teams.length} équipes`);
  } catch (error) {
    console.error("Erreur lors de la mise à jour :", error);
  }
}

updateTeam();
