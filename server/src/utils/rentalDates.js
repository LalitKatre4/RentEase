// Calculate rental end date using calendar months
const calculateRentalEndDate = (startDate, tenureMonths) => {
  const endDate = new Date(startDate);
  const originalDay = endDate.getUTCDate();

  // Move to the first day to prevent month overflow
  endDate.setUTCDate(1);
  endDate.setUTCMonth(endDate.getUTCMonth() + tenureMonths);

  // Clamp to the last valid day of the target month
  const lastDay = new Date(
    Date.UTC(
      endDate.getUTCFullYear(),
      endDate.getUTCMonth() + 1,
      0
    )
  ).getUTCDate();

  endDate.setUTCDate(Math.min(originalDay, lastDay));

  return endDate;
};

module.exports = calculateRentalEndDate;