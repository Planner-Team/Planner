import mongoose, { ObjectId, Types } from 'mongoose';
import { Dayjs } from 'dayjs';

export const ROLES = {
  ADMIN: 'admin',
  COMPLEX_LEAD: 'departmentHead',
  TEAM_LEAD: 'teamLead',
  DEPARTMENT_LEAD: 'departmentLead',
  READ_ONLY_LEAD: 'readonlyLead',
  READ_ONLY: 'readonly',
  TASK_ASSIGN: 'taskAssigner',
};

export interface UserInfo {
  username: string;
  workId: string;
  role: string;
  isMonitor: boolean;
  team: string;
  _id: string;
  teamViewPermissions?: [];
  section: string;
  name?: string;
}

export interface UserInfoToken {
  user: UserInfo;
  token: string;
}
export interface ShiftData {
  numOfShifts: number;
  shiftWithTask: number;
  allTaskOfShifts: number;
  allTaskOfShiftsThatCompleted: number;
  presentBetween: number;
  numOfUser: number;
}

export type ShiftTypes = 'shift' | 'chore' | 'absence';

export type TypeOfTeam =
  | 'web'
  | 'סוג 1'
  | 'סוג 2'
  | 'סוג 3'
  | 'סוג 4'
  | 'סוג 5'
  | 'סוג 6'
  | 'סוג 7';

export interface User {
  _id: string;
  teamViewPermissions: string[];
  name: string;
  username: string;
  workId: string;
  profession: string;
  section: string;
  uniqueId?: string;
  active: boolean;
  activeDates: ActiveDate[];
  role:
    | 'admin'
    | 'teamLead'
    | 'departmentHead'
    | 'readonly'
    | 'taskAssigner'
    | 'departmentLead'
    | 'readonlyLead';
  archive: Archive[];
  isonCall: boolean;
  isManager: boolean;
  vacationGroup: 'onceEveryThreeWeeks' | 'onceEveryTwoWeeks' | 'everyweeks';
  vacationType: 'threeDays' | 'fourDays';
  vacationGroupIndex: number;
  gender?: string;
  level?: string;
  phone?: string;
  endDate?: Date;
  vacationTypeVersion?: number;
}
export interface UserDidplayOnGraph {
  name: string;
}
export interface Team {
  members: string[] | [];
  name: string;
  display: Display;
  permitTaskAssign: boolean;
  isVisibleValue: boolean;
  _id: string;
  type?: TypeOfTeam;
  section?: string;
}

export interface Slot {
  users: string[];
  date: string;
  shift?: Types.ObjectId | string;
  _id?: Types.ObjectId | string;
  teamLeadNote?: string;
  globalTasks?: { task: string; completed: boolean }[];
  departmentResponsible?: string;
}
export interface PopulatedSlot {
  _id: string | undefined;
  users: User[];
  date: string;
  shift: Shift;
  teamLeadNote: string;
  globalTasks?: { task: string; completed: boolean }[];
  departmentResponsible?: Department;
}

export interface PopulateUser {
  _id: string;
  teamViewPermissions: string[];
  name: string;
  username: string;
  workId: string;
  profession: string;
  section: string;
  uniqueId?: string;
  active: boolean;
  activeDates: ActiveDate[];
  role:
    | 'admin'
    | 'teamLead'
    | 'departmentHead'
    | 'readonly'
    | 'taskAssigner'
    | 'departmentLead'
    | 'readonlyLead';
  archive: Archive[];
  isonCall: boolean;
  isManager: boolean;
  vacationGroup: 'onceEveryThreeWeeks' | 'onceEveryTwoWeeks' | 'everyweeks';
  vacationType: 'threeDays' | 'fourDays';
  vacationGroupIndex: number;
  level?: string;
  phone?: string;
}
export interface PopulateSlot {
  _id?: string;
  users: PopulateUser[];
  date: Date;
  shift: PopulateShift;
  teamLeadNote: string;
  globalTasks?: { task: string; completed: boolean }[];
  departmentResponsible?: Department;
}
export interface SlotWithTasks {
  slot: PopulateSlot;
  slotTask: SlotTask | null;
}
export interface Shift {
  _id?: Types.ObjectId | string;
  title: string;
  color: string;
  type: 'shift' | 'chore' | 'absence';
  startTime: string;
  endTime: string;
  isFullDay: boolean;
  daysOfWeek:
    | [
        | 'sunday'
        | 'monday'
        | 'tuesday'
        | 'wednesday'
        | 'thursday'
        | 'friday'
        | 'saturday',
      ]
    | string[];
  notes?: string;
  x?: boolean;
  team: string[];
  archives: boolean;
  isActive: boolean;
  prioritization?: number;
  nonRecurring: boolean;
  isDepartment: boolean;
  blocked?: boolean;
  isOperational: boolean;
  dailyTasks?: {
    day: string;
    tasks: string[];
  }[];
  scaleValue: number;
  staffing: number;
  updatedAt?: string;
}

export type PopulateShift = Omit<Shift, 'team'> & {
  team: Team[];
};

export interface Notification {
  date: Date;
  team: string;
  messages: string[];
  _id?: string;
}
export interface propDrilling {
  displayType: 'day' | 'week' | 'month';
  setDisplayType: React.Dispatch<
    React.SetStateAction<'day' | 'week' | 'month'>
  >;
  allMyTeams: Team[] | null;
  activeTeam: string | null;
  setActiveTeam: React.Dispatch<React.SetStateAction<string | null>>;
  selectedType: ShiftTypes[];
  setSelectedType: React.Dispatch<React.SetStateAction<ShiftTypes[]>>;
  setSelectedDate: React.Dispatch<React.SetStateAction<Dayjs>>;
  teamUsers: PopulateUser[];
  selectedUsers: User[];
  setSelectedUsers: React.Dispatch<React.SetStateAction<User[]>>;
}
export interface SlotTask {
  _id: ObjectId;
  slotId: string;
  taskByUser:
    | [
        {
          user: User;
          tasks: [
            {
              _id?: string
              task: string;
              completed: boolean;
            },
          ];
        },
      ]
    | null;
  teamLeadNote: string;
  date: Date;
}
export interface Task {
  user: any | null;
  tasks: any | null;
}

export interface ShiftPageProps {
  startDate: Dayjs | null;
  endDate: Dayjs | null;
  userInfo: UserInfo | null;
  shifts: Shift[];
  teamSlots: PopulateSlot[];
  setTeamSlots: React.Dispatch<React.SetStateAction<PopulateSlot[]>>;
  teamUsers: PopulateUser[];
  dates: Dayjs[];
  // getSlots?: () => void;
}

export interface Display {
  active: boolean;
  date: Date;
}

export interface ActiveDate {
  team: string;
  date: Date[];
}

export interface Archive {
  team: string;
  state: boolean;
}
export interface RequestRegister {
  fullname: string;
  username: string;
  workId: string;
  role: string;
  teamName: string;
  cause: string;
  status: 'canceld' | 'progress' | 'confirm';
}

export interface IGroup {
  name: string;
  shifts: string[];
}

export interface IInterTeamTable {
  name: string;
  createdBy: string;
  // teams: string[];
  // createdBy: Types.ObjectId;
  teams: string[];
  groups: IGroup[];
  createdAt: Date;
  isBlock: boolean | undefined;
}

export interface IGroupPopulate {
  name: string;
  shifts: PopulateShift[];
}

export interface IInterTeamTablePopulate {
  _id: string;
  name: string;
  createdBy: string;
  teams: string[];
  groups: IGroupPopulate[];
  createdAt: Date;
}
export interface UsersInSlot {
  startTime: any;
  endTime: any;
  usersId: string[];
  date: string;
  title: string;
}

export interface Department {
  _id: string;
  name: string;
  section: string;
  subject: string;
  users: string[];
  teams: Team[];
  color: string;
}
