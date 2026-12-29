/**
 * User fields that the calendar and assignment screens need. Contact and
 * personal details (phone, worker number, level, gender, end date) stay out.
 */
export const SLOT_USER_FIELDS = [
  "_id",
  "name",
  "username",
  "role",
  "profession",
  "section",
  "active",
  "activeDates",
  "archive",
  "teamViewPermissions",
  "isonCall",
  "isManager",
  "isMonitor",
];

/** The same list, in the form that mongoose `select` accepts. */
export const SLOT_USER_SELECT = SLOT_USER_FIELDS.join(" ");

/** Copies only the allowed fields. For aggregation results, which skip `select`. */
export const toSlotUser = (user: any) =>
  Object.fromEntries(
    SLOT_USER_FIELDS.filter((field) => field in user).map((field) => [
      field,
      user[field],
    ])
  );
