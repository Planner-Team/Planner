import { PopulateUser } from "./types";

export const isActiveInDateRange = (
  user: PopulateUser,
  dateRange:Date[],
) => {
  const startDate = new Date(dateRange[0]).getTime();
  const endDate = new Date(dateRange[dateRange.length - 1]).getTime();

  const isActive = user.activeDates.find((date) => {
    return date.date?.some((d) => {
      const currentTime = new Date(d).getTime();
      return currentTime >= startDate && currentTime <= endDate;
    });
  });
  return isActive;
};