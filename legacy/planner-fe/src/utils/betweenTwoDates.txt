const betweenTwoDate = (date, startDate, endDate) => {
  const start = new Date(startDate);
  const end = new Date(endDate);

  return date >= start && date <= end;
};
export default betweenTwoDate;
