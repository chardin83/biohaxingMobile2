// These signals store grams per meal. Weekly progress counts qualifying dates.
export const dailyGramsForWeeklyGoal: Readonly<Record<string, number | undefined>> = {
  blueberry_grams: 150,
};

export const tracksGrams = (target: { unit: string; trackingKey: string }) =>
  target.unit === 'g' || dailyGramsForWeeklyGoal[target.trackingKey] !== undefined;
