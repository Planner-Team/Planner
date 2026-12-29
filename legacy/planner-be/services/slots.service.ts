import { Team } from "../models/team";
import { ShiftModel } from "../models/shift";
import { SlotModel } from "../models/slot";
import { managesTeams, toId } from "../utils/permissions";

/** Loads a shift with its teams, for permission checks. */
export const findShiftWithTeams = (shiftId: unknown) =>
  ShiftModel.findById(shiftId).populate<{ team: Team[] }>("team");

/** The stored shift that a slot belongs to, or null when either is missing. */
export const findShiftOfSlot = async (slotId: unknown) => {
  const slot = await SlotModel.findById(slotId).exec();
  return slot ? findShiftWithTeams(slot.shift) : null;
};

/** Out of these slots, the ids of those in teams that the user manages. */
export const findManagedSlotIds = async (
  slotIds: unknown[],
  user: Express.User
): Promise<Set<string>> => {
  const slots = await SlotModel.find({ _id: { $in: slotIds } }, { shift: 1 }).lean();
  const shifts = await ShiftModel.find(
    { _id: { $in: slots.map((slot) => slot.shift) } },
    { team: 1 }
  ).lean();
  const managed = new Set(
    shifts.filter((shift) => managesTeams(user, shift.team)).map(toId)
  );
  return new Set(
    slots.filter((slot) => managed.has(toId(slot.shift))).map(toId)
  );
};
