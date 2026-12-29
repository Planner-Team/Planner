import express from "express";
import dotenv from "dotenv";
import {
  createUser,
  deleteUser,
  getAllUsers,
  getUsersOfTeam,
  identifyUsername,
  updateUser,
  getOneUser,
  getSectionManagers,
  getDepartmentUsers,
} from "../controllers/users.controllers";
export const userRouter = express.Router();
import { domainAuth } from "../middlewares/user-auth";
import passport, { requireSso, ssoStrategy } from "../config/ssoStrategy";
import AuthenticatedRequest from "../types/types";
import { verify, verifyWithVisitors } from "../middlewares/get-user";
import {
  createUserValidation,
  ValidateNewUser,
} from "../middlewares/userValidation";
import { onCallGuard } from "../middlewares/onCallGuard";
import { s3Client } from "../config/s3Client";
import {
  GetObjectCommand,
  PutObjectCommand,
  DeleteObjectCommand,
  StorageClass,
} from "@aws-sdk/client-s3";
dotenv.config();

/*----- SSO AUTH -----*/
userRouter.get("/login", requireSso, (req: any, res, next) => {
  passport.authenticate("sso", {
    failureRedirect: "/login",
    additionalParams: { RelayState: req.headers.referer },
  } as any)(req, res, next);
});

userRouter.post(
  "/sso/callback",
  requireSso,
  passport.authenticate("sso", {
    failureRedirect: "/login",
  }),
  async (req: any, res) => {
    try {
      const { username, uniqueId } = req?.user;
      if (!username) {
        return res.status(400).send("Missing parameter username");
      }
      if (!uniqueId) {
        return res.status(400).send("Missing parameter UniqueID");
      }
      // uniqueID format: "username@domain"
      // as the variable name suggests we derive the username from the uniqueID string in order to
      // verify it with the username field of the User model
      const derivedUsername = uniqueId.split("@")[0];
      const usersData = await identifyUsername(derivedUsername);

      if (usersData.length === 0) {
        return res.status(500).send("Failed to identify user");
      }
      // Only the token, and after "#": browsers do not send that part to any
      // server, so it stays out of access logs and Referer headers
      return res
        .status(302)
        .redirect(
          `${process.env.FE_URL}/setCookie#token=${encodeURIComponent(
            usersData[0].token
          )}`
        );
    } catch (error) {
      return res.status(500).send(error);
    }
  }
);

userRouter.get("/metadata.xml", requireSso, (_req, res) => {
  const metadata = ssoStrategy!.generateServiceProviderMetadata(null, null);
  res.type("application/xml");
  return res.status(200).send(metadata);
});

userRouter.get("/verify", verifyWithVisitors, async (req, res) => {
  console.log(req.user?.username + ", " + new Date());
  try {
    const usersData = await identifyUsername(req.user?.username ?? "");
    if (Array.isArray(usersData) && usersData.length > 0) {
      res.status(200).json({ users: usersData });
    } else {
      res.status(404).json({ message: "Users not found" });
    }
  } catch (err) {
    console.log(err);
    res.status(500).json(err);
  }
});

/*----- DOMAIN AUTH -----*/
userRouter.get("/identify", domainAuth, async (req, res) => {
  try {
    // The NTLM middleware also continues after a failed login
    if (!req.domainUser?.authenticated || !req.domainUser.username) {
      return res.status(401).json({ message: "Domain login failed" });
    }
    const usersData = await identifyUsername(req.domainUser.username);
    if (usersData.length > 0) {
      res.status(200).json({ users: usersData });
    } else {
      res.status(500).json({ message: "Failed to identify user" });
    }
  } catch (err) {
    console.log(err);
    res.status(500).json(err);
  }
});

userRouter.post(
  "/create",
  verify,
  ValidateNewUser,
  async (req: AuthenticatedRequest, res: any) => {
    const status = await createUser(req.body, req.user);
    res.status(status.code).json({ msg: status.msg, code: status.code });
  }
);

userRouter.get("/get-all", verify, async (req: AuthenticatedRequest, res) => {
  const status = await getUsersOfTeam((req.query as any).teamId, req.user); // TODO get teamIds from user
  if (status.code !== 200) {
    res.status(status.code).json({ msg: status.msg });
  } else res.status(status.code).json({ users: status.users });
});

//this route is for the electron feature
userRouter.get(
  "/get-one-user/:socketId",
  verify,
  async (req: AuthenticatedRequest, res) => {
    const status = await getOneUser(req.user, req.params.socketId);
    if (status.code !== 200) {
      res.status(status.code).json({ msg: status.msg });
    } else res.status(status.code).json({ slots: status.msg });
  }
);

userRouter.get(
  "/get-all-admin",
  verify,
  async (req: AuthenticatedRequest, res) => {
    const status = await getAllUsers(req.user);
    if (status.code !== 200) {
      res.status(status.code).json({ msg: status.msg });
    } else
      res.status(status.code).json({ users: status.users, msg: status.msg });
  }
);
userRouter.get(
  "/get-section-managers/:section",
  verify,
  async (req: AuthenticatedRequest, res) => {
    const { section } = req.params;
    const status = await getSectionManagers(req.user, section);
    if (status.code !== 200) {
      res.status(status.code).json({ msg: status.msg });
    } else
      res.status(status.code).json({ users: status.users, msg: status.msg });
  }
);
userRouter.get(
  "/get-department-users/:departmentId",
  verify,
  async (req: AuthenticatedRequest, res) => {
    const { departmentId } = req.params;
    const status = await getDepartmentUsers(req.user, departmentId);
    if (status.code !== 200) {
      res.status(status.code).json({ msg: status.msg });
    } else
      res.status(status.code).json({ users: status.users, msg: status.msg });
  }
);
userRouter.put(
  "/update",
  verify,
  ValidateNewUser,
  async (req: AuthenticatedRequest, res) => {
    const status = await updateUser(
      req.body.userId,
      req.body.currentTeam,
      req.body.user,
      req.user
    );

    res.status(status.code).json({ msg: status.msg, code: status.code });
  }
);

userRouter.delete("/delete", verify, async (req: AuthenticatedRequest, res) => {
  const status = await deleteUser((req.query as any).userId, req.user);
  if (status.code !== 200) {
    res.status(status.code).json({ msg: status.msg });
  } else res.status(status.code).json({ msg: status.msg });
});

userRouter.post("/on-call", verify, onCallGuard, async (req, res) => {
  res.status(200).json("ok");
});

userRouter.get("/picture/:workerId", verify, async (req, res) => {
  const { workerId } = req.params;
  if (!workerId) {
    console.log("Missing workerId");
    return res.status(400).json("Missing workerId");
  }
  try {
    const downloadParams = {
      Bucket: "pictures",
      Key: workerId + ".jpg",
    };
    const response = await s3Client.send(new GetObjectCommand(downloadParams));

    if (response.Body) {
      (response.Body as any).pipe(res);
    } else {
      res.status(404).send("File not found");
    }
  } catch (error) {
    console.log('NoSuchKey');
    return res.status(500).json(`An Error Occured ${error}`);
  }
});

