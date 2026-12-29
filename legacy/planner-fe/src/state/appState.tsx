import { makeAutoObservable, observable, reaction, runInAction } from 'mobx';
import { createContext, useContext } from 'react';
import {
  createNotification,
  createShift,
  updatePrioritizationShift,
  createSlot,
  createSlotTask,
  deleteSlot,
  deleteSlotTask,
  createUser,
  deleteShift,
  deletetNotification,
  getAllTeamSlots,
  getMyTeams,
  getNotifications,
  getRole,
  // getSlotTaskById,
  getSlotTaskByDay,
  getShifts,
  getTeamUsers,
  updateShift,
  updateSlot,
  updateSlotTask,
  updateTeam,
  updateUser,
  updatetNotification,
  deleteUser,
  createTeam,
  deleteTeam,
  updateDailyTasks,
  createRequestRegister,
  getMyRequestRegister,
  getAllRequestsRegister,
  updateRequest,
  getOneUserSlotsElectron,
  getTeamSlots,
  deleteTable,
  updateSlotElectron,
  getAllDepartments,
  getAllUsers,
  shabetzSlot,
  // getUserSlotTasks,
  getSlotTaskByRange,
  getSlotTaskById,
  getVacationRequests,
} from '../services/apiService';
import {
  PopulateSlot,
  PopulateUser,
  Shift,
  ShiftTypes,
  Slot,
  Team,
  User,
  UserInfo,
  UserInfoToken,
  SlotTask,
  Notification,
  Display,
  RequestRegister,
  UsersInSlot,
  Department,
  SlotWithTasks,
} from '../utils/types';
import {
  addWeeks,
  eachDayOfInterval,
  endOfDay,
  endOfMonth,
  endOfWeek,
  isSameDay,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import { saveUserToken } from '../utils/session';
import getUserDataForTeam from '../utils/archiveState';
import {
  DEFAULT_HOME_VIEW,
  getHomeView,
  setHomeView,
} from '../utils/viewStorage';

export function populatedSlotToDtoSlot(slot: PopulateSlot): Slot {
  return {
    date: new Date(slot.date).toISOString(),
    shift: slot.shift._id!,
    users: slot.users.map((u) => u._id!),
    _id: slot._id,
    teamLeadNote: slot?.teamLeadNote,
    globalTasks: slot?.globalTasks,
  };
}
// function endOfTwoWeeks(date: Date) {
//   return endOfWeek(addWeeks(date, 1))
// }
export class AppState {
  public userInfo: UserInfo | null = null;
  public allRolesUsers: UserInfoToken[] | null = null;
  public myTeams: Team[] = [];
  public activeTeamUsers: PopulateUser[] = [];
  public activeTeamId: string | null = null;
  public displayPermission: Display | null = null;
  public activeTeamShiftsAllTypes: Shift[] = [];
  public teamSlots: PopulateSlot[] = observable.array<PopulateSlot>([]);
  public isOperationalSlots: ('operational' | 'not-operational')[] = [
    'operational',
  ];
  public allDepartments: Department[] = [];
  public globalAllSlots: PopulateSlot[] = [];
  public allSlots: PopulateSlot[] = [];
  public selectedDate: Date = new Date();
  public filterEndDate: Date = endOfWeek(new Date());
  public filterStartDate: Date = startOfWeek(new Date());
  public selectedShiftTypes: string[] = [];
  public selectedShift: string[] = ['shift'];
  public selectedTeams: string[] = this.myTeams.map((team) => team?.name);
  public filteredUsers: User[] = [];
  public isLoading: boolean = false;

  // ---- Tasks
  public taskLoading: boolean = false;
  public slotTaskCache: Record<string, SlotTask | null> = {};

  // For the user storage and shift board
  public usersInAbsence: UsersInSlot[] = [];
  public usersInChore: UsersInSlot[] = [];
  public usersInShift: UsersInSlot[] = [];

  public selectedUsers: User[] = [];
  public tasks: SlotTask[] = [];
  // My vacation requests with status 'pending' — used by the UserStats
  // "בקשות ממתינות" card. Lives in the store (not the VacationModal module
  // map) so it is fetched on page load and stays mobx-reactive.
  public myVacationRequests: any[] = [];
  public notes: Notification[] = [];
  public shifts: Shift[] = [];
  public bigCalendar: boolean = false;
  public myRequestRegister: RequestRegister | null = null;
  public allRequestForRegister: RequestRegister[] | null = null;
  public socketId: string = '';
  public socketRefetch: boolean = false;
  public loadingPageElectron: boolean = false;
  public electronOneUser: any[] = [];
  public dateRange: Date[] = eachDayOfInterval({
    start: startOfWeek(this.selectedDate),
    end: endOfWeek(this.selectedDate),
  });
  public displayConfig: string = getHomeView() ?? DEFAULT_HOME_VIEW;
  public setDisplayConfig(displayConfig: string) {
    this.displayConfig = displayConfig;
    setHomeView(displayConfig);
  }
  public displayType: 'day' | 'week' | 'month' = 'week';

  constructor() {
    makeAutoObservable(this);
    reaction(() => [this.activeTeamId], () => {
      this.slotTaskCache = {};
      return Promise.all([
        (this.filteredUsers = []),
        this.fetchActiveTeamUsers(),
        this.fetchActiveTeamShifts(),
        this.fetchOneUserElectron(),
        this.activeTeamId ? this.loadDay(this.activeTeamId) : Promise.resolve(),
      ]);
    });
    reaction(
      () => [this.activeTeamId, this.teamSlots],
      () =>
        Promise.all([
          // this.getSlotTaskByIds(
          //   this.teamSlots?.map((slot) => (slot?._id ?? 1).toString()) ?? [],
          // ),
          this.getUserPresence(),
        ]),
    );
    reaction(
      () => [this.userInfo],
      () => Promise.all([this.fetchAllDepartments()]),
    );
    reaction(
      () => [
        this.filterEndDate,
        this.filteredUsernames,
        this.selectedShiftTypes,
        this.activeTeamShiftsAllTypes,
      ],
      () => {
        const p1 = this.fetchActiveTeamSlots();
        const p2 = this.fetchActiveGetNotes();

        Promise.all([p1, p2]).catch((err) => {
          console.error('Error in reaction:', err);
        });
      },
    );
    reaction(() => [this.socketRefetch], () => {
      return Promise.all([
        this.fetchActiveTeamSlots(),
        this.fetchOneUserElectron(),
        this.activeTeamId ? this.loadRange(this.activeTeamId) : Promise.resolve(),
      ]);
    });
  }

  public async loadData() {
    await this.fetchUserInfo();
  }
  public async fetchAllUsers() {
    const users: User[] = (await getAllUsers()) ?? [];
    // Never let a user without a permissions array reach the UI: every
    // statistics component calls user.teamViewPermissions.includes(...).
    this.selectedUsers = users.map((user) => ({
      ...user,
      teamViewPermissions: Array.isArray(user.teamViewPermissions)
        ? user.teamViewPermissions
        : [],
    }));
  }

  // The same physical worker has one User record per role (persona) sharing
  // one username; a request may have been submitted under any of them.
  public async fetchMyVacationRequests() {
    try {
      const all = (await getVacationRequests()) ?? [];
      const personaIds = new Set<string>(
        ([
          ...(this.allRolesUsers ?? []).map((r) => r.user._id),
          this.userInfo?._id,
        ].filter(Boolean) as string[]),
      );
      this.myVacationRequests = all.filter(
        (v: any) => v.status === 'pending' && personaIds.has(v.requestedBy),
      );
    } catch (e) {
      console.error('fetchMyVacationRequests', e);
    }
  }

  public async fetchAllDepartments() {
    try {
      const departments = await getAllDepartments();
      if (departments) {
        runInAction(() => {
          this.allDepartments = departments;
        });
      }
    } catch (error) {
      console.error(error);
    }
  }

  //computed functions
  public get getCentralDepartments() {
    return this.allDepartments?.filter((m) => m.section === 'אזור ראשי');
  }

  public async fetchAllSlots(start: any, end: any) {
    try {
      const slots = await getTeamSlots({
        startDate: start,
        endDate: end,
      });
      if (slots) {
        this.globalAllSlots = slots;
        this.allSlots = slots;
      }
    } catch (error) {
      console.error(error);
    }
  }

  public updateSelectedTeams(updated: string[]) {
    this.selectedTeams = updated;
  }

  public updateIsOperational(updated: ('operational' | 'not-operational')[]) {
    this.isOperationalSlots = updated;
  }

  public updateAllSlots(slots: PopulateSlot[]) {
    this.allSlots = slots;
  }

  public restartAllSlots() {
    this.allSlots = this.globalAllSlots;
  }

  public async fetchUserInfo() {
    const role = await getRole();
    const savedUserData = sessionStorage.getItem('user-data');

    this.allRolesUsers = role; // array of tokens

    // No users: the request failed, and getRole already moved to another page
    if (!role?.length) return;

    if (savedUserData) {
      const userData = JSON.parse(savedUserData);
      const savedRole = role.find((element) => {
        return (
          element.user._id === userData.id &&
          element.user.role === userData.role
        );
      });
      // The saved role may have been changed or removed since
      const currectRole = savedRole ?? role[0];
      saveUserToken(currectRole.token);
      this.userInfo = currectRole.user;
    } else {
      saveUserToken(role[0].token);
      this.userInfo = role[0].user;
    }
  }
  public async fetchGetShifts(teamId?: string) {
    if (teamId) return await getShifts(teamId);
    if (this.activeTeamId) return await getShifts(this.activeTeamId);
  }

  public async fetchQueryGetShifts(teamId?: string) {
    if (teamId) return await getShifts(teamId);
    if (this.activeTeamId) return await getShifts(this.activeTeamId);
  }

  public async setSocketId(socketId: string) {
    this.socketId = socketId;
  }

  private socketFetchTimeout: ReturnType<typeof setTimeout> | null = null;

  public setSocketRefetch() {
    if (this.socketFetchTimeout) clearTimeout(this.socketFetchTimeout);
    this.socketFetchTimeout = setTimeout(() => {
      runInAction(() => {
        this.socketRefetch = !this.socketRefetch;
      });
    }, 250);
  }
  public async fetchUpdateShift(
    shift: Shift,
    shiftId: string,
    fromArchive: boolean,
  ) {
    await updateShift(shiftId, shift, fromArchive);
    this.activeTeamShiftsAllTypes = await this.fetchGetShifts();
  }
  public async fetchDeleteShift(shiftId: string) {
    await deleteShift(shiftId);
    this.activeTeamShiftsAllTypes = await this.fetchGetShifts();
  }
  public async fetchCreateShift(shift: Shift) {
    const res: any = await createShift(shift);
    this.activeTeamShiftsAllTypes = await this.fetchGetShifts();
    return { code: res.status, id: res.data.shift._id };
  }
  public async fetchUpdatePrioritizationShift(shifts: Shift[]) {
    await updatePrioritizationShift(shifts);
    this.activeTeamShiftsAllTypes = await this.fetchGetShifts();
  }

  public async updateDailyTasks(
    shiftId: string,
    dailyTasks: Shift['dailyTasks'],
  ) {
    await updateDailyTasks(shiftId, dailyTasks);
    this.activeTeamShiftsAllTypes = await this.fetchGetShifts();
  }

  public async fetchMyTeams(flag?: boolean) {
    const myTeams = await getMyTeams();
    this.myTeams = myTeams;
    if (!flag && myTeams?.length > 0) {
      this.activeTeamId = myTeams[0]._id;
      this.displayPermission = myTeams[0].display;
      this.displayConfig = getHomeView() ?? DEFAULT_HOME_VIEW;
    }
  }

  public async updateTeam(team: Partial<Team>, teamId: string) {
    const data = await updateTeam(team, teamId);
    const myTeams = await getMyTeams();
    this.myTeams = myTeams;
    await this.fetchActiveTeamSlots();
    return data;
  }

  public async fetchActiveTeamUsers() {
    const teamUsers = this.activeTeamId
      ? await getTeamUsers(this.activeTeamId)
      : [];

    runInAction(() => {
      this.activeTeamUsers = teamUsers;
    });
  }

  public async fetchActiveTeamShifts() {
    const teamShifts = this.activeTeamId
      ? await getShifts(this.activeTeamId)
      : [];
    runInAction(() => {
      this.activeTeamShiftsAllTypes = teamShifts;
    });
  }

  public get activeTeamShifts() {
    return this.activeTeamShiftsAllTypes?.filter(
      (shift) => shift.type === 'shift',
    );
  }

  public get activeTeamChores() {
    return this.activeTeamShiftsAllTypes?.filter(
      (shift) => shift.type === 'chore',
    );
  }

  public get activeTeamAbsences() {
    return this.activeTeamShiftsAllTypes?.filter(
      (shift) => shift.type === 'absence',
    );
  }

  public get currentTeam() {
    return this.myTeams?.find(
      (team) => team._id.toString() === this.activeTeamId,
    );
  }

  public get activeTeamPermitTaskAssign(): boolean {
    return this.currentTeam?.permitTaskAssign ?? false;
  }

  public async fetchActiveTeamSlots(
    all?: boolean,
    allProps?: { teamIds?: []; startDate: any; endDate: any },
  ) {
    this.isLoading = true;
    const teamSlots = this.activeTeamId
      ? await getAllTeamSlots({
        teamIds:
          all && allProps?.teamIds ? allProps?.teamIds : [this.activeTeamId],
        endDate: all && allProps ? allProps?.endDate : this.filterEndDate,
        includeShiftTypes: this.selectedShiftTypes,
        includeUsernames: this.filteredUsernames,
        startDate:
          all && allProps ? allProps?.startDate : this.filterStartDate,
        socketId: this.socketId || undefined,
        all: all,
      })
      : [];
    runInAction(() => {
      if (all) {
        this.allSlots = teamSlots;
        this.globalAllSlots = teamSlots;
      } else
        this.teamSlots = teamSlots?.map((slot) => ({
          ...slot,
          date: new Date(slot.date),
        }));
      this.isLoading = false;
    });
  }

  public async fetchOneUserElectron() {
    this.loadingPageElectron = true;
    if (this.socketId) {
      const oneUser = await getOneUserSlotsElectron({
        socketId: this.socketId,
      });
      runInAction(() => {
        this.electronOneUser = oneUser;
      });
    }
  }

  public removeShiftType(typeToRemove: ShiftTypes) {
    this.selectedShiftTypes = this.selectedShiftTypes.filter(
      (type) => type != typeToRemove,
    );
  }
  public addShiftType(typeToAdd: ShiftTypes) {
    this.selectedShiftTypes = [...this.selectedShiftTypes, typeToAdd];
  }

  public get filteredUsernames() {
    return this.filteredUsers.map((user) => user.username);
  }

  public activeUserOnSpecificDay(dayNumber: number): PopulateUser[] {
    return this.activeTeamUsers
      .filter(
        (user) =>
          user.active &&
          !getUserDataForTeam(user, this.activeTeamId ?? '').archive &&
          (user.role === 'readonly' || user.role === 'teamLead'),
      )
      .filter((user) => {
        if (user.isonCall) {
          let test = user.activeDates.filter((active) => {
            return active.team === this.activeTeamId;
          });
          if (
            test[0]?.date.some((date1) => {
              return (
                new Date(date1).getDay() === dayNumber &&
                this.dateRange.some((date) => {
                  return (
                    date.getTime() ===
                    new Date(new Date(date1).setHours(0, 0, 0, 0)).getTime()
                  );
                })
              );
            })
          ) {
            return true;
          } else return false;
        } else return true;
      });
  }

  public async removeUserFromSlot(
    userId: string,
    slotId: string,
    newDataIfNeed?: PopulateSlot[],
    noFetchAllSlots?: boolean,
  ) {
    let foundSlot;
    if (newDataIfNeed) {
      foundSlot = newDataIfNeed.find((slot) => slot._id?.toString() === slotId);
    } else {
      foundSlot = this.teamSlots.find(
        (slot) => slot._id?.toString() === slotId,
      );
    }

    if (foundSlot) {
      if (foundSlot.users.length === 1 && foundSlot._id) {
        await deleteSlot(foundSlot._id?.toString());
        if (noFetchAllSlots) {
          const slotIndex = this.teamSlots?.findIndex((s) => s._id === slotId);
          this.teamSlots[slotIndex] = {
            ...this.teamSlots[slotIndex],
            users: this.teamSlots[slotIndex].users.filter(
              (u) => u._id !== userId,
            ),
          };
          return { slotToDelete: foundSlot, action: 'delete' };
        } else {
          await this.fetchActiveTeamSlots();
          return { slotToDelete: foundSlot, action: 'delete' };
        }
      } else {
        const updatedSlot = {
          ...populatedSlotToDtoSlot(foundSlot),
          users: foundSlot.users
            .filter((u) => u._id.toString() !== userId)
            .map((u) => u._id),
        };
        await updateSlot(updatedSlot, slotId);
        if (noFetchAllSlots) {
          const slotIndex = this.teamSlots?.findIndex((s) => s._id === slotId);
          this.teamSlots[slotIndex] = {
            ...this.teamSlots[slotIndex],
            users: this.teamSlots[slotIndex].users.filter(
              (u) => u._id !== userId,
            ),
          };
          return { slotToUpdate: updatedSlot, action: 'update' };
        } else {
          await this.fetchActiveTeamSlots();
          return { slotToUpdate: updatedSlot, action: 'update' };
        }
      }
    }
  }
  public async removeFromTableUserFromSlot(
    userId: string,
    slotId: string,
    teamSlotsTable: any,
  ) {
    const foundSlot = teamSlotsTable.find(
      (slot) => slot._id?.toString() === slotId,
    );
    if (foundSlot) {
      if (foundSlot.users.length === 1 && foundSlot._id) {
        await deleteSlot(foundSlot._id?.toString());
        await this.fetchActiveTeamSlots();
      } else {
        await updateSlot(
          {
            ...populatedSlotToDtoSlot(foundSlot),
            users: foundSlot.users
              .filter((u) => u._id.toString() !== userId)
              .map((u) => u._id),
          },
          slotId,
        );
        await this.fetchActiveTeamSlots();
      }
    }
  }

public async removeUserFromSlotTask(userId: string, slotId: string[]) {
  getSlotTaskById(slotId, this.socketId).then(async (response) => {
    const slotTask = response?.data?.slotTask ?? response?.[0] ?? null;

    if (slotTask && Array.isArray(slotTask?.taskByUser)) {
      const newSlotTakByUser = slotTask.taskByUser
        ?.filter((u) => u.user._id.toString() !== userId)
        .map((u) => u);

      slotTask.taskByUser = newSlotTakByUser;

      if (newSlotTakByUser.length > 0) {
        await updateSlotTask(slotTask._id, {
          ...slotTask,
          taskByUser: newSlotTakByUser,
        });
      } else {
        await deleteSlotTask(slotTask._id);
      }

      await this.fetchActiveTeamSlots();
    }
  });
}

  public async updateSlotElectron(checkOrNot: boolean, slotId: string) {
    await updateSlotElectron(checkOrNot, slotId);
    await this.fetchActiveTeamSlots();
  }

  public async updateSlot(slot: PopulateSlot | Slot, slotId: string) {
    if (typeof slot.shift !== 'string') {
      await updateSlot(populatedSlotToDtoSlot(slot as PopulateSlot), slotId);
    } else {
      await updateSlot(slot as Slot, slotId);
    }
    await this.fetchActiveTeamSlots();
  }

  public async getSlotTaskByIds(slotIds: string | string[]) {
    const tasks = this.activeTeamId ? await getSlotTaskById(slotIds, this.socketId) : [];

    runInAction(() => {
      this.tasks = tasks
        ? tasks.map((slotTasks) => ({
          ...slotTasks,
          date: new Date(slotTasks.date),
        }))
        : [];
    });

    return this.tasks;
  }

  public async getSlotTaskByRange(teamId: string) {
    const tasks = this.activeTeamId
      ? await getSlotTaskByRange(
        this.filterStartDate,
        this.filterEndDate,
        teamId,
        this.socketId
      )
      : [];

    runInAction(() => {
      this.tasks = tasks
        ? tasks.map((slotTasks: any) => ({
          ...slotTasks,
          date: new Date(slotTasks.date),
        }))
        : [];
    });

    return this.tasks;
  }

  public async getSlotTaskByDay(teamId: string) {
    const tasks = this.activeTeamId
      ? await getSlotTaskByDay(this.selectedDate, teamId, this.socketId)
      : [];

    runInAction(() => {
      this.tasks = tasks
        ? tasks.map((slotTasks) => ({
          ...slotTasks,
          date: new Date(slotTasks.date),
        }))
        : [];
    });

    return this.tasks;
  }

  // ================= TASKS =================

  /**
   * Derived list of day slots + their cached SlotTask (or null).
   * Equivalent to the old `slotsWithTasks` useMemo in the hook.
   */
  public get slotsWithTasks(): SlotWithTasks[] {
    const isAdmin = this.userInfo?.role === 'admin' || this.userInfo?.role === 'teamLead';

    const dateObj = this.selectedDate ? new Date(this.selectedDate) : null;

    const targetSlots = (this.teamSlots ?? []).filter(
      (s) =>
        (!dateObj || isSameDay(new Date(s.date), dateObj)) &&
        s.shift?.type === 'shift' &&
        s.shift?.isActive !== false,
    ) as PopulateSlot[];

    const result = targetSlots.map((s) => {
      const slotId = s._id?.toString();
      const cached = slotId ? (this.slotTaskCache[slotId] ?? null) : null;
      const slotTask =
        cached && cached.slotId?.toString() === slotId ? cached : null;
      return { slot: s, slotTask };
    });

    return isAdmin ? result : result.filter((item) => item.slotTask != null);
  }

  public cacheSlotTask(slotId: string, slotTask: SlotTask | null) {
    const key = slotId?.toString();
    if (!key) return;
    this.slotTaskCache = { ...this.slotTaskCache, [key]: slotTask };
  }

  public cacheSlotTasks(slotTasks: SlotTask[], replace = false) {
    const bySlotId: Record<string, SlotTask | null> = {};
    slotTasks.forEach((task) => {
      const id = task.slotId?.toString();
      if (id) bySlotId[id] = task;
    });
    this.slotTaskCache = replace
      ? { ...bySlotId }                    // wipe & rebuild from server
      : { ...this.slotTaskCache, ...bySlotId };
    return bySlotId;
  }

  public async loadDay(teamId: string) {
    this.taskLoading = true;
    try {
      const allSlotTasks = await this.getSlotTaskByDay(teamId);
      this.cacheSlotTasks(allSlotTasks ?? []); // authoritative — replace
      return allSlotTasks;
    } finally {
      this.taskLoading = false;
    }
  }

  public async loadRange(teamId: string) {
    this.taskLoading = true;
    try {
      const allSlotTasks = await this.getSlotTaskByRange(teamId);
      this.cacheSlotTasks(allSlotTasks ?? []);
      return allSlotTasks;
    } finally {
      this.taskLoading = false;
    }
  }

  public async updateSlotTasks(slotTaskId: any, newSlotTask: any) {
    const slotId = newSlotTask?.slotId?.toString();   // normalize before keying
    const previous = slotId ? (this.slotTaskCache[slotId] ?? null) : null;

    if (slotId) {
      this.cacheSlotTask(slotId, {
        ...previous,
        _id: slotTaskId,
        slotId,
        taskByUser: newSlotTask.taskByUser,
        date: previous?.date ?? new Date(),
      } as unknown as SlotTask);
    }


    try {
      const result = await updateSlotTask(slotTaskId, newSlotTask);

      const serverSlotTask = result?.slotTask ?? result?.data?.slotTask ?? result ?? null;

      if (serverSlotTask && slotId) {
        this.cacheSlotTask(slotId, serverSlotTask as SlotTask);
      }

      return serverSlotTask;
    } catch (error) {
      if (slotId) this.cacheSlotTask(slotId, previous);
      throw error;
    }
  }

  public async createSlotTask(slotId, taskByUser, currentDate) {
    const key = slotId?.toString();
    const res = await createSlotTask(slotId, taskByUser, currentDate);
    const created = res?.slotTask ?? null;
    if (created && key) this.cacheSlotTask(key, created);
    await this.fetchActiveTeamSlots();
    if (this.activeTeamId) await this.loadDay(this.activeTeamId);
    return created;
  }

  public async deleteSlot(slotId: string) {
    await deleteSlot(slotId);
    await this.fetchActiveTeamSlots();
  }

  public async createNote(note: Notification) {
    await createNotification(note);
    this.fetchActiveGetNotes();
  }
  public async getMyRequestForRegister(username: string) {
    try {
      this.myRequestRegister = await getMyRequestRegister(username);
    } catch (err) {
      console.log(err);
    }
  }
  public async getAllRequestsForRegister() {
    try {
      this.allRequestForRegister = await getAllRequestsRegister(
        this.userInfo?.role,
      );
    } catch (err) {
      console.log(err);
    }
  }
  public async createRequestForRegister(request: RequestRegister) {
    try {
      await createRequestRegister(request);

      return 'success';
    } catch (err) {
      return err;
    }
  }
  public async updateRequestRegister(request: RequestRegister) {
    try {
      await updateRequest(request);
      await this.getAllRequestsForRegister();
    } catch (err) {
      return err;
    }
  }

  public async createSlot(slot: Slot) {
    const response = await createSlot(slot, this.socketId);
    this.teamSlots.push({ ...response, date: new Date(response.date) });
    this.isLoading = false;
    return response;
  }

  public async shabetzSlot(slot: Slot) {
    const response = await shabetzSlot(slot);
    const existSlotIndex = this.teamSlots.findIndex(
      (s) => s._id === response._id,
    );
    if (existSlotIndex === -1) {
      this.teamSlots.push({ ...response, date: new Date(response.date) });
    } else {
      this.teamSlots[existSlotIndex] = {
        ...this.teamSlots[existSlotIndex],
        users: response?.users,
      };
    }
    this.isLoading = false;
    return response;
  }

  public async deleteSlotTask(slotTaskId: string) {
    await deleteSlotTask(slotTaskId);
    await this.fetchActiveTeamSlots();
  }

  public async fetchActiveGetNotes() {
    const notifications =
      this.activeTeamId && this.filterStartDate && this.filterEndDate
        ? await getNotifications(
          this.activeTeamId,
          this.filterStartDate,
          this.filterEndDate,
        )
        : [];
    runInAction(() => {
      this.notes = notifications;
    });
  }
  public async updateUser(user: User, currentTeam: string, userId: string) {
    const res = await updateUser(user, currentTeam, userId);
    await this.fetchActiveTeamUsers();
    return res;
  }
  public async deleteUser(userId: string) {
    await deleteUser(userId);
    await this.fetchActiveTeamUsers();
  }
  public async createUser(user: User) {
    const res = await createUser(user);
    await this.fetchActiveTeamUsers();
    return res;
  }

  public async fetchActiveUpdateNotes(note: Notification, messages: string[]) {
    if (note._id) await updatetNotification(note._id.toString(), messages);

    await this.fetchActiveGetNotes();
  }
  public async fetchActiveDeleteNotes(note: Notification) {
    if (note._id) await deletetNotification(note._id.toString());
    await this.fetchActiveGetNotes();
  }
  public async createTeam(team: Team) {
    const data = await createTeam(team);
    await this.fetchMyTeams();
    return data;
  }

  public async deleteTeam(teamId: string | null) {
    await deleteTeam(teamId);

    await this.fetchMyTeams();
  }
  public async deleteTable(id: string | null) {
    await deleteTable(id);
  }

  public mapSlot = (slot: PopulateSlot) => ({
    startTime: slot.shift?.startTime,
    endTime: slot.shift?.endTime,
    date: new Date(slot.date).toString(),
    usersId: slot.users?.map((user) => user._id),
    title: slot.shift?.title,
  });
  public getUserPresence = () => {
    const slots = this.teamSlots?.filter((slot) => slot.shift !== null);

    const { absence, chores, shift } = slots?.reduce(
      (acc, slot: PopulateSlot) => {
        if (slot.shift?.type === 'absence') {
          acc.absence.push(this.mapSlot(slot));
        } else if (slot.shift?.type === 'chore') {
          acc.chores.push(this.mapSlot(slot));
        } else if (slot.shift?.type === 'shift') {
          acc.shift.push(this.mapSlot(slot));
        }
        return acc;
      },
      {
        absence: [] as UsersInSlot[],
        chores: [] as UsersInSlot[],
        shift: [] as UsersInSlot[],
      },
    );

    this.usersInAbsence = absence;
    this.usersInChore = chores;
    this.usersInShift = shift;
  };

  public setSelectedDate = (selectedDates: Date[]) => {
    this.selectedDate = selectedDates[0];
    this.dateRange = selectedDates;
    this.updateFilters();
  };

  public setDisplayType = (type: 'day' | 'week' | 'month') => {
    this.displayType = type;
    this.updateFilters();
  };

  private updateFilters = () => {
    const date = this.selectedDate;
    switch (this.displayType) {
      case 'day':
        this.filterStartDate = startOfDay(date);
        this.filterEndDate = endOfDay(date);
        break;
      case 'week':
        this.filterStartDate = startOfWeek(date);
        this.filterEndDate = endOfWeek(date);
        break;
      case 'month':
        this.filterStartDate = startOfMonth(date);
        this.filterEndDate = endOfMonth(date);
        break;
    }
    this.dateRange = eachDayOfInterval({
      start: this.filterStartDate,
      end: this.filterEndDate,
    });
  };
}

const appStateInstance = new AppState();

const AppStateContext = createContext<AppState>(appStateInstance);

export const AppStateProvider = ({ children }: { children: any }) => {
  return (
    <AppStateContext.Provider value={appStateInstance}>
      {children}
    </AppStateContext.Provider>
  );
};
export const useAppState = () => useContext(AppStateContext);
