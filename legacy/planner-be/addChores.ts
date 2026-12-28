import ExcelJS, { Row, Cell } from "exceljs";
import { TeamModel } from "./models/team";
import { ShiftModel } from "./models/shift";
import mongoose from "mongoose";
let workbook = new ExcelJS.Workbook();
mongoose.connect("mongodb://localhost:27017/planner");
workbook.xlsx
  .readFile("./chores.xlsx")
  .then(function () {
    let worksheet = workbook.getWorksheet("Sheet1");
    let title: string;
    let notes: string;
    let startTime: string;
    let endTime: string;
    let isFullDay: boolean = false;
    let color = "rgb(51 159 55)";
    if (worksheet)
      // Get the first worksheet
      worksheet.eachRow(async function (row: Row, rowNumber) {
        const teams = await TeamModel.find({});
        isFullDay = false;
        color = `rgb(${rowNumber * 8} ${90 + rowNumber * 8} ${rowNumber * 8})`;
        // Iterate over each row
        if (row.hasValues) {
          row.eachCell((cell, index) => {
            if (index === 1) title = cell.text;
            if (index === 2) notes = cell.text;
            if (index === 3) {
              startTime = cell.text.split("-")[0].replace("-", "");
              endTime = cell.text.split("-")[1];
            }
            if (row.findCell(index)?.text === "מתחילת היום" && index === 2) {
              let hours = row.findCell(index + 1)?.text.split(":")[0];
              if (hours) {
                isFullDay = true;
                startTime = `${new Date(
                  new Date().setHours(parseInt(hours), 1)
                ).getHours()}:00`;
                endTime = `${new Date(
                  new Date().setHours(parseInt(hours) - 1)
                ).getHours()}:59`;
              }
            }
            if (
              row.findCell(index)?.text === "כל היום" &&
              index === 2 &&
              row.findCell(index + 1)?.text !== "כל היום"
            ) {
              let hours = row.findCell(index + 1)?.text.split(":")[0];
              if (hours) {
                isFullDay = true;
                startTime = `${new Date(
                  new Date().setHours(parseInt(hours), 1)
                ).getHours()}:00`;
                endTime = `${new Date(
                  new Date().setHours(parseInt(hours) - 1)
                ).getHours()}:59`;
              }
            } else if (cell.text === "כל היום" && index === 3) {
              isFullDay = true;
              startTime = "00:01";
              endTime = "23:59";
            }
          });
        }
        teams.forEach((team) => {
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
            team: team,
          });
          chore.save();
        });
      });
  })
  .catch(function (err) {
    console.log(err);
  });
