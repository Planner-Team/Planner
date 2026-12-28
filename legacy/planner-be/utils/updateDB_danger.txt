import mongoose, { Types } from "mongoose";
import { DepartmentModel } from "../models/departments";
import { TeamModel } from "../models/team";
const connect = async () => {
  try {
    mongoose.connect("mongodb://localhost:27017/planner");
    console.log("connect");
  } catch (error) {
    console.log("no-connect");
  }
};
async function updatesectionFieldEfficient() {
  await connect();

  try {
    const departments = await DepartmentModel.find({ section: "אזור ראשי" });

    const allTeamIds: Types.ObjectId[] = [];
    departments.forEach((department) => {
      if (department.teams && department.teams.length > 0) {
        allTeamIds.push(...department.teams);
      }
    });

    const uniqueTeamIds = [...new Set(allTeamIds)];

    if (uniqueTeamIds.length > 0) {
      await TeamModel.updateMany(
        { _id: { $in: uniqueTeamIds } },
        { $set: { section: "אזור ראשי" } }
      );

      console.log(`Mise à jour de ${uniqueTeamIds.length} équipes`);
    } else {
      console.log("Aucune équipe à mettre à jour");
    }
  } catch (error) {
    console.error("Erreur lors de la mise à jour :", error);
  }
}

updatesectionFieldEfficient();
