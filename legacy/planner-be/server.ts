import express from "express";
import mongoose from "mongoose";
import session from "express-session";
import fs from "fs";
import cors from "cors";
import { readFileSync } from "fs";
import dotenv from "dotenv";
import http, { createServer } from "http";
import https, { request } from "https";
import path, { dirname, normalize } from "path";
import passport from "./config/ssoStrategy";
import swaggerJsdoc from "swagger-jsdoc";
import swaggerUi from "swagger-ui-express";
import { shiftRouter } from "./routes/shifts.routes";
import { teamRouter } from "./routes/teams.routes";
import { userRouter } from "./routes/users.routes";
import { slotRouter } from "./routes/slots.routes";
import { notificationRouter } from "./routes/notifications.routes";
import { slotTaskRouter } from "./routes/slotTask.routes";
import { initializeSocket } from "./socket";
import { registerRouter } from "./routes/requestRegister.routes";
import { tableRouter } from "./routes/interTeamTable.routes";
import { departmentRouter } from "./routes/departments.routes";
import { getUsersOfTeam } from "./controllers/users.controllers";
import { getDirectoryMembers } from "./services/users.service";
import { vacationRouter } from "./routes/vacation.routes";
import { verify } from "./middlewares/get-user";
import { rejectOperators } from "./middlewares/rejectOperators";

const app = express();
dotenv.config();

const options = {
  failOnErrors: true, // Whether or not to throw when parsing errors. Defaults to false.
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Hello World",
      version: "1.0.0",
    },
  },
  apis: ["./routes/*routes*.ts"],
};

const openapiSpecification = swaggerJsdoc(options);

const api = express.Router();
app.use(express.json());
app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    name: "session",
    // cookie:{
    //   secure:true,
    //   httpOnly:true,
    //   sameSite:"none"
    // }
  })
);

app.use(express.urlencoded({ extended: false }));
app.use(passport.initialize());
app.use(passport.session());
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", process.env.FE_URL as string);
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET, POST, OPTIONS, PUT, PATCH, DELETE"
  );
  res.setHeader(
    "Access-Control-Allow-Headers",
    "X-Requested-With,content-type"
  );
  res.setHeader("Access-Control-Allow-Credentials", "true");

  next();
});

app.use(
  cors({
    origin: process.env.FE_URL,
  })
);
const server =
  // process.env.ENV === "dev"
  //   ? 
    https.createServer(
      {
        cert: fs.readFileSync("./certificates/server.pem"),
        key: fs.readFileSync("./certificates/key.pem"),
      },
      app
    )
    // : https.createServer(
    //   {
    //     pfx: readFileSync(normalize(process.env.CERT_PATH as string)),
    //     passphrase: process.env.PASSPHRASE,
    //   },
    //   app
    // );



initializeSocket(server);

app.use("/docs", swaggerUi.serve, swaggerUi.setup(openapiSpecification));
app.use("/api", rejectOperators, api);

app.use("/media", express.static(path.join(__dirname, "media")));

app.get("/api/videos", (req, res) => {
  const mediaDir = path.join(__dirname, "media");
  fs.readdir(mediaDir, (err, files) => {
    if (err) return res.status(500).json({ error: "failed to read media" });

    files.sort();
    const videos = files
      .filter((f) => f.endsWith(".mp4"))
      .map((f) => {
        const workName = f.replace(".mp4", "");
        const displayName = workName.replace(/^\d+_/, "");
        return {
          name: displayName,
          url: `${req.protocol}://${req.get("host")}/media/${f}`,
        };
      });
    res.json(videos);
  });
});

api.get("/hello", (req, res) => {
  res.send("hello world");
});

api.post("/get-directory-members", verify, async (req, res) => {
  const team = req.body.team;

  try {
    const response = await getDirectoryMembers(team);
    res.status(200).json(response);
  } catch (err) {
    console.log(err);
    res.status(500).json(err);
  }
});

api.get("/download", (req, res) => {
  const filePath = path.join(__dirname, "electronApp", "PlannerTask.exe");
  res.download(filePath, "PlannerTask.exe");
});

api.use("/shifts", shiftRouter);
api.use("/teams", teamRouter);
api.use("/users", userRouter);
api.use("/slots", slotRouter);
api.use("/notifications", notificationRouter);
api.use("/tasks", slotTaskRouter);
api.use("/requestRegister", registerRouter);
api.use("/tables", tableRouter);
api.use("/departments", departmentRouter);
api.use("/vacation", vacationRouter);

mongoose.connect(process.env.MONGO ?? "").then(() => {
  server.listen(process.env.PORT ?? 443, () => {
    console.log(`listening on port ${process.env.PORT}`);
  });
});
