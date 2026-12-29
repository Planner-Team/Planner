import mongoose from "mongoose";
import { DepartmentModel } from "../models/departments";
const connect = async () => {
  try {
    mongoose.connect("mongodb://localhost:27017/planner");
    console.log("connect");
  } catch (error) {
    console.log("no-connect");
  }
};
const getFilteredPauseSchedule = async (startDate, endDate) => {
  await connect();

  const pipeline = [
    // 1. Filtre les departments où section = "אזור ראשי"
    {
      $match: {
        section: "אזור ראשי",
      },
    },

    // 2. Jointure avec les équipes
    {
      $lookup: {
        from: "teams",
        localField: "teams",
        foreignField: "_id",
        as: "teamsData",
      },
    },

    // 3. Déplier les équipes
    {
      $unwind: "$teamsData",
    },

    // 4. Recherche des shifts - utiliser seulement le premier élément du tableau team
    {
      $lookup: {
        from: "shifts",
        let: { teamId: "$teamsData._id" },
        pipeline: [
          {
            $match: {
              // Utiliser $arrayElemAt pour prendre le premier élément du tableau team
              $expr: {
                $eq: ["$$teamId", { $arrayElemAt: ["$team", 0] }],
              },
            },
          },
          {
            $match: {
              title: "תורנות לילה",
            },
          },
        ],
        as: "shiftsData",
      },
    },

    // 5. Filtrer les documents qui ont au moins un shift
    {
      $match: {
        shiftsData: { $ne: [] },
      },
    },

    // 6. Déplier les shifts
    {
      $unwind: "$shiftsData",
    },

    // 7. Jointure avec les slots
    {
      $lookup: {
        from: "slots",
        localField: "shiftsData._id",
        foreignField: "shift",
        as: "slotsData",
      },
    },

    // 8. Déplier les slots
    {
      $unwind: "$slotsData",
    },

    // 9. Filtre les slots par date
    {
      $match: {
        $and: [
          { "slotsData.date": { $gte: startDate } },
          { "slotsData.date": { $lte: endDate } },
        ],
      },
    },

    // 10. Jointure avec les utilisateurs
    {
      $lookup: {
        from: "users",
        localField: "slotsData.users",
        foreignField: "_id",
        as: "usersData",
      },
    },

    // 11. Projection finale
    {
      $project: {
        departmentName: 1,
        teamName: "$teamsData.name",
        teamType: "$teamsData.type",
        slotDate: "$slotsData.date",
        userNames: {
          $reduce: {
            input: "$usersData",
            initialValue: "",
            in: {
              $cond: {
                if: { $eq: ["$$value", ""] },
                then: "$$this.name",
                else: { $concat: ["$$value", ", ", "$$this.name"] },
              },
            },
          },
        },
      },
    },
  ];

  return await DepartmentModel.aggregate(pipeline);
};
async function getPlanning() {
  const today = new Date();
  const targetWeek = new Date(today);
  targetWeek.setDate(today.getDate() + 7);
}

getPlanning();
