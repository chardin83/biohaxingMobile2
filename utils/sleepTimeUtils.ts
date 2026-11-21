// Utility functions for sleep time calculations
import type { ClockTime } from '@/types/ClockTime';

export const DEFAULT_BEDTIME: ClockTime = '23:00';

export function isExerciseWithinFourHoursBeforeBedtime(recordedAt: string, bedtime: ClockTime): boolean | undefined {
  const exerciseAt = new Date(recordedAt);
  const [hours, minutes] = bedtime.split(':').map(Number);
  const bedtimeAt = new Date(exerciseAt);
  bedtimeAt.setHours(hours, minutes, 0, 0);
  if (!Number.isFinite(bedtimeAt.getTime())) return undefined;
  if (bedtimeAt < exerciseAt) bedtimeAt.setDate(bedtimeAt.getDate() + 1);
  const millisecondsUntilBedtime = bedtimeAt.getTime() - exerciseAt.getTime();
  return millisecondsUntilBedtime > 0 && millisecondsUntilBedtime <= 4 * 60 * 60 * 1000;
}

/**
 * Returns the number of minutes from midnight for a given Date.
 */
export function minutesFromMidnight(value: Date): number {
  return value.getHours() * 60 + value.getMinutes();
}
