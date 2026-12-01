// Utility functions for sleep time calculations
import type { ClockTime } from '@/types/ClockTime';

export const DEFAULT_BEDTIME: ClockTime = '23:00';

export function getHoursFromBedtime(recordedAt: string, bedtime: ClockTime): number {
  if (typeof bedtime !== 'string') return Number.NaN;

  const eventAt = new Date(recordedAt);
  const [hours, minutes] = bedtime.split(':').map(Number);
  if (!Number.isInteger(hours) || hours < 0 || hours > 23 || !Number.isInteger(minutes) || minutes < 0 || minutes > 59) return Number.NaN;

  const bedtimeAt = new Date(eventAt);
  bedtimeAt.setHours(hours, minutes, 0, 0);
  const sameDayDifference = bedtimeAt.getTime() - eventAt.getTime();
  const adjacentBedtime = new Date(eventAt);
  adjacentBedtime.setDate(eventAt.getDate() + (sameDayDifference < 0 ? 1 : -1));
  adjacentBedtime.setHours(hours, minutes, 0, 0);
  const adjacentDayDifference = adjacentBedtime.getTime() - eventAt.getTime();
  return Math.min(Math.abs(sameDayDifference), Math.abs(adjacentDayDifference)) / 3_600_000;
}

export function isExerciseWithinFourHoursOfBedtime(recordedAt: string, bedtime: ClockTime): boolean | undefined {
  const hoursFromBedtime = getHoursFromBedtime(recordedAt, bedtime);
  return Number.isFinite(hoursFromBedtime) ? hoursFromBedtime <= 4 : undefined;
}

/**
 * Returns the number of minutes from midnight for a given Date.
 */
export function minutesFromMidnight(value: Date): number {
  return value.getHours() * 60 + value.getMinutes();
}
