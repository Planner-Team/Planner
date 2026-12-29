import axios from 'axios';
import {
  Slot,
  Notification,
  Shift,
  Team,
  User,
  SlotTask,
  RequestRegister,
  IInterTeamTable,
} from '../utils/types';
import { navigateTo } from '../utils/navigate';
import { clearUserToken, readUserToken } from '../utils/session';
import { notification } from 'antd';

const workUrl = `${process.env.REACT_APP_SERVER || ''}`;

function createAxiosClient(token?: string) {
  const payload = { baseURL: workUrl, withCredentials: true };
  if (token) {
    (payload as any).headers = {
      Authorization: `Bearer ${token}`,
    };
  }
  const client = axios.create(payload);
  client.interceptors.response.use(undefined, (error) => {
    if (token && isLoginExpired(error)) signInAgain();
    return Promise.reject(error);
  });
  return client;
}

/** The server marks an expired login with this code. Other 401 answers are not about login. */
const isLoginExpired = (error: any) =>
  error?.response?.data?.code === 'AUTH_REQUIRED';

/** Drops the expired token and starts the login of the current environment. */
const signInAgain = () => {
  clearUserToken();
  if (process.env.REACT_APP_ENV === 'dev') window.location.reload();
  else authenticateUser();
};

// The first requests of a page are sent before App sets the token
let axiosClient = createAxiosClient(readUserToken() ?? undefined);

export function setAuthToken(token: string) {
  axiosClient = createAxiosClient(token);
}

export const authenticateUser = () => {
  try {
    navigateTo(`${process.env.REACT_APP_SERVER}/users/login`);
  } catch (error) {
    console.error(error);
  }
};

export const getRole = async () => {
  try {
    //the previous route (for domain auth) is : /users/identify
    // console.log(process.env.REACT_APP_ENV);

    const response =
      process.env.REACT_APP_ENV === 'dev'
        ? await axios.get(`${workUrl}/users/identify`, {
            withCredentials: true,
          })
        : await axiosClient.get('/users/verify', {
            withCredentials: true,
          });
    //previous route (for domain auth) property is: response.data.data

    return response.data.users;
  } catch (err: any) {
    console.error(err);
    console.log(err.response);
    if (isLoginExpired(err)) return;
    if (err.response?.status === 404) {
      navigateTo(`/register/${err.response.data.username}`);
    } else {
      navigateTo('/serverError');
    }
  }
};

export const getMyTeams = async () => {
  try {
    const response = await axiosClient.get(`/teams/get-my-teams`);

    return response.data.teams;
  } catch (err) {
    console.error(err);
  }
};

export const getTeamUsers = async (teamId: string) => {
  try {
    const response = await axiosClient.get(`/users/get-all`, {
      params: { teamId },
    });
    return response.data.users.members;
  } catch (err) {
    console.error(err);
  }
};
export const getAllUsers = async () => {
  try {
    const response = await axiosClient.get(`/users/get-all-admin`);
    return response.data.users;
  } catch (err) {
    console.error(err);
  }
};
export const fetchSectionManagers = async (section: string) => {
  try {
    const response = await axiosClient.get(
      `/users/get-section-managers/${section}`,
    );
    return response.data.users;
  } catch (err) {
    console.error(err);
  }
};
export const fetchDepartmentUsers = async (departmentId: string) => {
  try {
    const response = await axiosClient.get(
      `/users/get-department-users/${departmentId}`,
    );
    return response.data.users;
  } catch (err) {
    console.error(err);
  }
};

export const getAllTeamSlots = async ({
  teamIds,
  startDate,
  endDate,
  includeShiftTypes,
  includeUsernames,
  socketId,
  all,
}: {
  teamIds: (string | undefined)[];
  startDate: Date;
  endDate: Date;
  includeShiftTypes: string[];
  includeUsernames: string[];
  socketId?: string;
  all?: boolean;
}) => {
  try {
    const response = await axiosClient.post(`/slots/get-all/${socketId}`, {
      teamIds,
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      includeShiftTypes,
      includeUsernames,
      all,
    });

    return response.data.allSlots;
  } catch (err) {
    console.error(err);
  }
};

export const getSlotTaskByRange = async (
  startDate: Date,
  endDate: Date,
  teamId: string,
  socketId: string,
) => {
  try {
    const response = await axiosClient.post(`/tasks/getSlotTaskByRange`, {
      startDate,
      endDate,
      teamId,
      socketId,
    });
    return response.data.slotTask ?? [];
  } catch (err) {
    console.error(err);
    return [];
  }
};



export const getOneUserSlotsElectron = async ({
  socketId,
}: {
  socketId: string;
}) => {
  try {
    const response = await axiosClient.get(
      `${process.env.REACT_APP_SERVER}/users/get-one-user/${socketId}`,
    );

    return response.data.slots;
  } catch (err: any) {
    if (err?.response?.status !== 404) console.error(err);
    return [];
  }
};

export const getTeamSlots = async ({
  startDate,
  endDate,
  includeShiftTypes,
  includeUsernames,
}: {
  startDate: Date;
  endDate: Date;
  includeShiftTypes?: string[];
  includeUsernames?: string[];
}) => {
  try {
    const response = await axiosClient.post(`/slots/get`, {
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      includeShiftTypes,
      includeUsernames,
    });

    return response.data.allSlots;
  } catch (err) {
    console.error(err);
  }
};

export const getSlotTaskById = async (slotId: string | string[] | undefined,   socketId: string,
) => {
  if (!slotId) return [];
  
  try {
    const response = await axiosClient.post(`/tasks/getSlotTaskById`, {
      slotIds: Array.isArray(slotId) ? slotId : [slotId],
      socketId,
    });
    return response.data?.slotTask ?? [];
  } catch (err: any) {
    if (err?.response?.status === 404) return [];
    console.error(err);
    return undefined;
  }
};

// export const getUserSlotTasks = async (selectedDate: Date, teamId: string) => {
//   try {
//     const response = await axiosClient.post('/tasks/getUserSlotTasks', {selectedDate, teamId});
//     const data = response.data;
//     if (Array.isArray(data?.slotTask)) return data.slotTask;
//     return [];
//   } catch (err) {
//     if (axios.isAxiosError(err) && err.response?.status === 404) {
//       return [];
//     }
//     console.error(err);
//     return [];
//   }
// };
export const deletetNotification = async (notificationId: string) => {
  try {
    const response = await axiosClient.delete(
      `/notifications/delete-notification/${notificationId}`,
    );
  } catch (error) {
    console.log(error);
  }
};
export const updatetNotification = async (
  notificationId: string,
  messages: string[],
) => {
  try {
    const response = await axiosClient.put(
      `/notifications/update-notification/${notificationId}`,
      {
        messages,
      },
    );
  } catch (error) {
    console.log(error);
  }
};
export const getNotifications = async (
  teamId: string,
  startDate: Date,
  endDate: Date,
) => {
  try {
    const response = await axiosClient.post(`/notifications/get-all`, {
      teamId,
      startDate,
      endDate,
    });

    return response.data.allNotification;
  } catch (error) {
    console.log(error);
  }
};
export const createNotification = async (notification: Notification) => {
  try {
    const res = await axiosClient.post(`/notifications/create-notification`, {
      notification: notification,
    });
  } catch (error) {
    console.log(error);
  }
};

export const getSlotTaskByDay = async ( date: Date, teamId: string,  socketId: string,) => {
  try {
    const response = await axiosClient.post(`/tasks/getSlotTaskByDay`, {
      selectedDate: date,
      teamId,
      socketId,
    });
    return response.data.slotTask ?? [];
  } catch (err) {
    console.error(err);
  }
};

export const updateSlot = async (slot: Partial<Slot>, slotId: string) => {
  try {
    const res = await axiosClient.put(`/slots/update`, {
      slotId: slotId,
      slot: slot,
    });

    return res.data.updateSlot;
  } catch (error) {
    console.log(error);
  }
};

export const updateSlotElectron = async (
  checkOrNot: boolean,
  slotId: string,
) => {
  try {
    await axiosClient.put(`/slots/updateFromElectron`, {
      id: slotId,
      check: checkOrNot,
    });
  } catch (error) {
    console.log(error);
  }
};

export const deleteSlot = async (slotId: string) => {
  try {
    const response = await axiosClient.delete(`/slots/delete/`, {
      params: { slotId: slotId },
    });
  } catch (error) {
    console.log(error);
  }
};

export const createSlot = async (slot: Slot, socketId: string) => {
  try {
    const res = await axiosClient.post(`/slots/create/${socketId}`, slot);

    return res.data.slot;
  } catch (error) {
    console.log(error);
  }
};

export const shabetzSlot = async (slot: Slot) => {
  try {
    const res = await axiosClient.post(`/slots/shabetz/`, slot);

    return res.data.slot;
  } catch (error) {
    console.log(error);
  }
};

export const updateSlotTask = async (
  slotTaskId: string,
  newSlotTask: SlotTask,
) => {
  try {
    const res = await axiosClient.post(`/tasks/updateSlotTask`, {
      slotTaskId: slotTaskId,
      newSlotTask: newSlotTask,
    });
    return res.data?.slotTask ?? null;
  } catch (error) {
    console.log(error);
    throw error
  }
};
export const createShift = async (shift: Shift) => {
  try {
    const res = await axiosClient.post(`/shifts/create`, shift);
    return res;
  } catch (error) {
    console.log(error);

    if ((error as any).response.data.message.includes('validation')) {
      notification.error({
        message: 'שגיאה פרטים חסרים',
      });
    }
    return error;
  }
};
export const getShifts = async (teamId: string) => {
  try {
    const res = await axiosClient.get(`/shifts/get-all`, {
      params: { teamId: teamId },
    });
    return res.data.allShifts;
  } catch (error) {
    console.log(error);
  }
};

export const getAllTeamsShifts = async (teams: string[]) => {
  try {
    const res = await axiosClient.post(`/shifts/all-teams`, teams);
    return res.data.allShifts;
  } catch (error) {
    console.log(error);
  }
};

export const getShiftssection = async () => {
  try {
    const res = await axiosClient.get(`/shifts/get-all-section`);
    return res.data.allShifts;
  } catch (error) {
    console.log(error);
  }
};

export const updateShift = async (
  shiftId: string,
  shift: Shift,
  fromArchive: boolean,
) => {
  try {
    const res = await axiosClient.put(`/shifts/update`, {
      shift: shift,
      shiftId: shiftId,
      fromArchive: fromArchive,
    });
  } catch (error) {
    console.log(error);
    throw error
  }
};

export const updatePrioritizationShift = async (shifts: Shift[]) => {
  try {
    const res = await axiosClient.put(`/shifts/updatePrioritization`, {
      shifts: shifts,
    });
  } catch (error) {
    console.log(error);
  }
};

export const updateDailyTasks = async (
  shiftId: string,
  dailyTasks: Shift['dailyTasks'],
) => {
  try {
    const res = await axiosClient.put('shifts/updateDailyTasks', {
      shiftId: shiftId,
      dailyTasks: dailyTasks,
    });
  } catch (error) {
    console.log(error);
  }
};

export const createSlotTask = async (slotId, taskByUser, currentDate) => {
  try {
    const res = await axiosClient.post(`/tasks/create`, { slotId, taskByUser, date: currentDate });
    return res.data;
  } catch (error) {
    console.error(error);
    return null;
  }
};
export const deleteShift = async (shiftId: string) => {
  try {
    const res = await axiosClient.delete(`/shifts/delete`, {
      params: { shiftId: shiftId },
    });
  } catch (error) {
    console.log(error);
  }
};

export const deleteSlotTask = async (slotTaskId: string) => {
  try {
    const res = await axiosClient.post(`/tasks/deleteSlotTask`, {
      slotTaskId: slotTaskId,
    });
  } catch (error) {
    console.log(error);
  }
};
export const updateTeam = async (team: Partial<Team>, teamId: string) => {
  try {
    const response = await axiosClient.put(`/teams/update`, {
      teamId: teamId,
      team: team,
    });
    return response.status;
  } catch (error) {
    console.log(error);
  }
};

export const updateUser = async (
  user: User,
  currentTeam: string,
  userId: string,
) => {
  try {
    const res = await axiosClient.put('/users/update', {
      userId: userId,
      currentTeam: currentTeam,
      user: user,
    });
    return res.data;
  } catch (error: any) {
    console.log(error);
    return error.response.data;
  }
};
export const createUser = async (user: User) => {
  try {
    const res = await axiosClient.post('/users/create', user);
    return res.data;
  } catch (error: any) {
    console.log(error);
    return error.response.data;
  }
};
export const deleteUser = async (id: string) => {
  try {
    const res = await axiosClient.delete('/users/delete', {
      params: { userId: id },
    });
  } catch (error) {
    console.log(error);
  }
};
export const createTeam = async (team: Team) => {
  try {
    const { status } = await axiosClient.post(`/teams/create`, team);
    return status;
  } catch (error) {
    let status = error as any;
    return status?.response?.status;
  }
};

export const deleteTeam = async (teamId: string | null) => {
  try {
    const res = await axiosClient.delete(`/teams/delete`, {
      params: { teamId: teamId },
    });
  } catch (error) {
    console.log(error);
  }
};
export const createRequestRegister = async (
  requestRegister: RequestRegister,
) => {
  try {
    await axiosClient.post(`/requestRegister/create`, {
      request: requestRegister,
    });
  } catch (error) {
    throw error;
  }
};
export const getMyRequestRegister = async (username: string) => {
  try {
    const res = await axiosClient.get(`/requestRegister/get/${username}`);
    return res.data.allRequests;
  } catch (error) {
    throw error;
  }
};
export const getAllRequestsRegister = async (role: string | undefined) => {
  try {
    const res = await axiosClient.get(`/requestRegister/getAll/${role}`);
    return res.data.allRequests;
  } catch (error) {
    throw error;
  }
};
export const updateRequest = async (requestRegister: RequestRegister) => {
  try {
    const res = await axiosClient.put(`/requestRegister/update`, {
      request: requestRegister,
    });
    return res.data.request;
  } catch (error) {
    throw error;
  }
};

export const createTable = async (table: IInterTeamTable) => {
  try {
    const res = await axiosClient.post(`/tables/create`, table);
    return res.data.table;
  } catch (error) {
    throw error;
  }
};

export const updateTable = async (table: IInterTeamTable, tableId: string) => {
  try {
    const res = await axiosClient.put(`/tables/update`, {
      table: table,
      tableId: tableId,
    });
    return res.data.table;
  } catch (error) {
    throw error;
  }
};
export const deleteTable = async (id: string | null) => {
  try {
    const res = await axiosClient.delete('/tables/delete', {
      params: { tableId: id },
    });
  } catch (error) {
    console.log(error);
  }
};

export const getAllInterteamtables = async (isBlock: boolean) => {
  try {
    const res = await axiosClient.get(`/tables/get-all/${isBlock}`);

    return res.data.allTables;
  } catch (error) {
    throw error;
  }
};

export const getAllDepartments = async () => {
  try {
    const res = await axiosClient.get(`/departments/get-all`);
    return res.data.departments;
  } catch (error) {
    throw error;
  }
};

/** Members of a group in the organization's directory: managers or coordinators. */
export const getDirectoryMembers = async (team: string) => {
  try {
    const res = await axiosClient.post('/get-directory-members', { team });
    return res.data;
  } catch (error) {
    console.error(error);
  }
};

export const getPlanning = async (startDate, endDate) => {
  try {
    const res = await axiosClient.post('/departments/get-planning', {
      startDate: startDate,
      endDate: endDate,
    });
    return res.data.departments;
  } catch (error) {
    console.log(error);
    throw error;
  }
};

export const createDepartment = async (
  department: {
    name: string;
    subject: string;
    teams: string[];
    users: string[];
  },
  edit: string | null,
) => {
  try {
    let res;
    if (edit) {
      res = await axiosClient.put(`/departments/update`, {
        departmentId: edit,
        newDepartment: department,
      });
      return res.data;
    } else {
      res = await axiosClient.post(`/departments/create`, department);
      return res.data;
    }
  } catch (error) {
    throw error;
  }
};

export const deleteDepartment = async (id: string) => {
  try {
    let res;
    if (id) {
      res = await axiosClient.delete(`/departments/delete?departmentId=${id}`);
      return res.data;
    }
  } catch (error) {
    throw error;
  }
};

export const generateVacation = async (id: string | null) => {
  try {
    if (id) {
      let res = await axiosClient.post(`/slots//vacance-auto`, { teamId: id });
      return res.data;
    }
  } catch (error) {
    throw error;
  }
};

export const getVacationRequests = async () => {
  try {
    const res = await axiosClient.get(`/vacation/get-request`);
    return res.data.vacationRequest;
  } catch (error) {
    console.error(error);
    return [];
  }
};
