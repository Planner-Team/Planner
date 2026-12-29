const compareDates = (date1: Date, date2: Date) => {
  const getValues = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    return { year, month, day };
  };

  const values1 = getValues(date1);
  const values2 = getValues(date2);

  return (
    values1.year === values2.year &&
    values1.month === values2.month &&
    values1.day === values2.day
  );
};

export default compareDates;
