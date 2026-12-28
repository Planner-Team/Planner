import mongoose from "mongoose";
import { TeamModel } from "../models/team";
import { addUserAction } from "../services/users.service";

const getActiveTeamIds = (user: any): string[] => {
  const activeTeams = new Set<string>();
  (user.teamViewPermissions || []).forEach((teamId: any) => {
    if (teamId) activeTeams.add(teamId.toString());
  });
  (user.archive || []).forEach((arch: any) => {
    const teamId = arch?.team?.toString();
    if (!teamId) return;
    if (arch.state) {
      activeTeams.delete(teamId);
    } else {
      activeTeams.add(teamId);
    }
  });
  return Array.from(activeTeams);
};

export const isUserActiveInAnotherTeam = (
  users: any[],
  currentTeam: string
): boolean => {
  const current = currentTeam.toString();
  return users.some((user) =>
    getActiveTeamIds(user).some((teamId) => teamId !== current)
  );
};

export const isUserInTeam = (users: any[], teamId: string): boolean => {
  const target = teamId.toString();
  return users.some(
    (user) =>
      (user.teamViewPermissions || []).some(
        (permissionTeam: any) => permissionTeam?.toString() === target
      ) ||
      (user.archive || []).some(
        (arch: any) => arch?.team?.toString() === target && !arch.state
      )
  );
};

export const userInOtherTeamCheck = async (
  checkUser: Express.User,
  userDto: Express.User
) => {
  let isInOtherTeam: boolean = false;
  checkUser.archive.forEach((arch) => {
    userDto.archive.forEach((arch2) => {
      if (arch.team.toString() !== arch2.team.toString() && !arch.state) {
        isInOtherTeam = true;
      }
    });
  });
  if (isInOtherTeam) {
    return { code: 400, msg: "היוזר כבר קיים בצוות אחר" };
  } else {
    try {
      await addUserAction(userDto);
      return { code: 200, msg: "יוזר התווסף בהצלחה" };
    } catch (error) {
      return { code: 500, msg: error };
    }
  }
};

export const isTheOnlyTeamLeaderInTheTeamCheck = async (
  currentTeam: any,
  userDto: Express.User
) => {
  const cteam = await TeamModel.findById(currentTeam).populate("members");
  let teamleads = 0;
  let teamleadsArr: string[] = [];
  cteam?.members.forEach((member) => {
    if ((member as any).role === "teamLead") {
      (member as any).archive.forEach((arch: any) => {
        if (
          (arch as any).team.toString() ===
            mongoose.Types.ObjectId.createFromHexString(
              currentTeam
            ).toString() &&
          !(arch as any).state
        ) {
          teamleadsArr.push((member as any).username);
          teamleads++;
        }
      });
    }
  });
  let isTheOnlyTeamLeader: boolean = false;
  userDto.archive.forEach((arch) => {
    if (
      (arch as any).team.toString() === currentTeam &&
      (arch as any).state &&
      teamleadsArr.includes(userDto.username) &&
      teamleads === 1
    )
      isTheOnlyTeamLeader = true;
  });
  if (isTheOnlyTeamLeader) {
    return {
      code: 401,
      msg: `יוזר זה הוא ראש הצוות היחיד בצוות זה, לא ניתן להעבירו לארכיון`,
    };
  }
};

export const theUserIsActiveInOtherTeamCheck = (
  userExist: any,
  currentTeam: any,
  userToUpdate: any,
  userDto: Express.User,
  teamActive: any
) => {
  if (
    userExist &&
    userToUpdate.archive.some(
      (arch: any) =>
        arch.team.toString() !== currentTeam && arch.state === false
    ) &&
    !userDto.isonCall &&
    !userExist.isManager
  ) {
    return {
      code: 401,
      msg: ` יוזר כבר פעיל בצוות אחר (${teamActive[0].name})`,
    };
  }
  if (
    userExist &&
    userToUpdate.archive.some(
      (arch: any) => arch.team.toString() === currentTeam && arch.state === true
    ) &&
    !userExist.isonCall &&
    userDto.isonCall
  ) {
    return {
      code: 401,
      msg: ` יוזר כבר פעיל בצוות אחר (${teamActive[0]?.name})`,
    };
  }
  if (
    userExist &&
    userDto.isonCall &&
    !userToUpdate.isonCall &&
    userToUpdate.archive.some(
      (arch: any) =>
        arch.team.toString() !== currentTeam && arch.state === false
    )
  ) {
    return {
      code: 401,
      msg: `יוזר כבר פעיל בצוות אחר בתור עובד קבוע (${teamActive[0].name})`,
    };
  }
  if (
    userExist &&
    userExist?.teamViewPermissions?.length > 1 &&
    !userDto.isonCall &&
    userToUpdate.isonCall
  ) {
    return {
      code: 401,
      msg: `יוזר כבר פעיל בצוות אחר בתור עובד onCall (${teamActive[0].name})`,
    };
  }
  if (
    userExist &&
    ((userToUpdate.archive.some(
      (arch: any) => arch.team.toString() === currentTeam && arch.state === true
    ) &&
      userDto.archive.some(
        (arch) => arch.team.toString() === currentTeam && arch.state === false
      )) ||
      (userToUpdate.archive.some(
        (arch: any) =>
          arch.team.toString() === currentTeam && arch.state === true
      ) &&
        userDto.archive.some(
          (arch) => arch.team.toString() === currentTeam && arch.state === false
        ))) &&
    !userDto.isonCall
  ) {
    return {
      code: 401,
      msg: `יוזר כבר פעיל בצוות אחר (${teamActive[0].name})`,
    };
  }
};

export const isAllTheConditionsGoodToUpdate = (
  userToUpdate: any,
  userDto: Express.User,
  currentTeam: any
) => {
  return (
    ((userToUpdate.vacationGroup !== userDto.vacationGroup ||
      userToUpdate.vacationType !== userDto.vacationType ||
      userToUpdate.vacationGroupIndex !== userDto.vacationGroupIndex ||
      userToUpdate.vacationTypeVersion !== userDto.vacationTypeVersion) &&
      userDto.active) ||
    (userToUpdate.archive.some(
      (arch: any) => arch.team.toString() === currentTeam && arch.state === true
    ) &&
      userDto.archive.some(
        (arch) => arch.team.toString() === currentTeam && arch.state === false
      ) &&
      !userDto.isonCall)
  );
};
