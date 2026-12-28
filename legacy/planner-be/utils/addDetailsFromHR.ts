import { UserModel } from "../models/user";
import request from "request";
import { config } from "dotenv";
import mongoose from "mongoose";

config();
interface Response {
  statusCode: number;
}

const connect = async () => {
  try {
    mongoose.connect("mongodb://localhost:27017/planner");
    console.log("connect");
  } catch (error) {
    console.log("no-connect");
  }
};

export const AddData = async (usernamesArr: string[]) => {
  for (const username of usernamesArr) {
    try {
      const cookie = `Authorization=${process.env.HR_API_COOKIE ?? ""}`;
      const { response, body }: { response: Response; body: string } =
        await new Promise((resolve, reject) => {
          request(
            {
              method: "POST",
              url: "https://hr-api.example.local/api/search",
              followRedirect: false,
              headers: {
                "Content-Type": "application/json",
                Cookie: cookie,
              },
              body: JSON.stringify({
                query: username,
                hierarchies: [],
                levels: [],
                exact: false,
                ignoreInactive: false,
              }),
              rejectUnauthorized: false,
            },
            (error, response, body) => {
              if (error) {
                reject(error);
              } else {
                resolve({ response, body });
              }
            }
          );
        });

      if (response.statusCode === 200 || response.statusCode === 201) {
        try {
          const persons = JSON.parse(body) || {};
          if (persons.length > 0) {
            const alreadyExist = await UserModel.find({
              username: username,
            });
            if (alreadyExist.length === 0) {
              console.log("This Person Not Exist In Permissions!");
              continue;
            }
            const newData = {
              ...alreadyExist,
              gender: persons[0].sex === "ז" ? "male" : "female",
              endDate: persons[0].endDate,
              level: persons[0].level,
              phone: persons[0].phoneNumber,
            };
            await UserModel.updateMany({ username: username }, newData);
          } else {
            console.log("Couldn't find this person!", username);
          }
        } catch (e) {
          console.log("Error parsing response:", e);
        }
      } else {
        console.log("Failed to retrieve user full name", username);
      }
    } catch (e) {
      console.log("Error:", e);
    }
  }
};

export const updateUsersFromHR = async () => {
  // await connect();
  console.log(new Date(), "Started HR API Update");
  const users = await UserModel.find({
    $or: [
      { endDate: { $exists: false } },
      { gender: { $exists: false } },
      { level: { $exists: false } },
      { phone: { $exists: false } },
    ],
  });

  const usernames = users.map((u) => u.username);
  console.log(usernames.length, "users to update");
  await AddData(usernames);
};
