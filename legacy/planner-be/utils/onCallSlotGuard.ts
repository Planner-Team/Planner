import { UserModel } from "../models/user";

/**
 * onCall (reserve) users may only be assigned to days covered by one of
 * their activeDates entries — this mirrors the hard block implemented in
 * the assign-page drop handler (ShiftBoard.tsx), so a stale or hand-crafted
 * API call can't bypass the frontend check.
 *
 * Returns the name of the first blocked user, or null when the whole set
 * may be assigned to the given date.
 */
export const findInactiveonCallUser = async (
  userIds: unknown[],
  slotDate: Date | string | undefined
): Promise<string | null> => {
  if (!slotDate) return null;
  const date = new Date(slotDate);
  if (isNaN(date.getTime()) || !userIds || userIds.length === 0) return null;

  // FE payloads can mix plain ObjectIds and populated user objects
  const ids = userIds.map((u: any) =>
    u && typeof u === "object" && u._id ? u._id : u
  );

  // Local midnight, matching the frontend comparison (setHours(0,0,0,0))
  const dayRef = new Date(date);
  dayRef.setHours(0, 0, 0, 0);
  const day = dayRef.getTime();

  const users = await UserModel.find(
    { _id: { $in: ids } },
    { name: 1, isonCall: 1, activeDates: 1 }
  ).lean();

  for (const user of users) {
    if (!user.isonCall) continue;
    const isActive = (user.activeDates ?? []).some((entry) =>
      (entry.date ?? []).some((d: Date | string) => {
        const dRef = new Date(d);
        dRef.setHours(0, 0, 0, 0);
        return dRef.getTime() === day;
      })
    );
    if (!isActive) return user.name ?? "unknown";
  }
  return null;
};