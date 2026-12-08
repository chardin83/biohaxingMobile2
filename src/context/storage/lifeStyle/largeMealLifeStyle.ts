import type { ClockTime } from '@/types/ClockTime';
import { getHoursFromBedtime } from '@/utils/sleepTimeUtils';

import type { DailyNutritionTracking, NutritionEntry } from '../nutrition/nutritionTypes';
import type { LifeStyleLog } from './lifeStyleTypes';

const MEAL_WINDOW_MS = 60 * 60 * 1000;

type DatedNutritionEntry = { date: string; entry: NutritionEntry };

function findLargeLateMeals(tracking: DailyNutritionTracking, calorieGoal: number, bedtime: ClockTime, pending?: DatedNutritionEntry) {
  const logged = Object.entries(tracking).flatMap(([date, day]) => day.entries.map(entry => ({ date, entry })));
  const candidates = pending
    ? logged.filter(({ date, entry }) => date !== pending.date || entry.id !== pending.entry.id).concat(pending)
    : logged;
  const entries = candidates
    .map(item => ({ ...item, timestamp: Date.parse(item.entry.recordedAt) }))
    .filter(({ entry, timestamp }) => Number.isFinite(timestamp) && Number.isFinite(entry.calories) && entry.calories > 0)
    .sort((a, b) => a.timestamp - b.timestamp || Number(a.entry.type === 'drink') - Number(b.entry.type === 'drink'));
  const meals: { date: string; recordedAt: string; startedAt: number; calories: number }[] = [];

  for (const { date, entry, timestamp } of entries) {
    const meal = meals.at(-1);
    if (meal && timestamp - meal.startedAt <= MEAL_WINDOW_MS) {
      meal.calories += entry.calories;
    } else if (entry.type !== 'drink') {
      meals.push({ date, recordedAt: entry.recordedAt, startedAt: timestamp, calories: entry.calories });
    }
  }

  return meals.filter(meal => meal.calories > calorieGoal * 0.3 && getHoursFromBedtime(meal.recordedAt, bedtime) <= 3);
}

export function syncLargeMealLifeStyle(log: LifeStyleLog, tracking: DailyNutritionTracking, calorieGoal: number, bedtime?: ClockTime): LifeStyleLog {
  if (!bedtime || !Number.isFinite(calorieGoal) || calorieGoal <= 0) return log;

  const meals = new Map(findLargeLateMeals(tracking, calorieGoal, bedtime).map(meal => [meal.date, meal.recordedAt]));
  const next = { ...log };
  for (const date of new Set([...Object.keys(log), ...meals.keys()])) {
    const existing = log[date]?.largeMealBeforeSleep;
    if (existing && existing.source !== 'journal') continue;
    const recordedAt = meals.get(date);
    if (existing?.recordedAt === recordedAt) continue;

    const day = { ...log[date] };
    if (recordedAt) day.largeMealBeforeSleep = { value: true, recordedAt, source: 'journal' };
    else delete day.largeMealBeforeSleep;
    if (Object.keys(day).length) next[date] = day;
    else delete next[date];
  }
  return next;
}

export function willLogLargeMealForEntry(
  log: LifeStyleLog,
  tracking: DailyNutritionTracking,
  pending: DatedNutritionEntry,
  calorieGoal: number,
  bedtime?: ClockTime,
): boolean {
  if (!bedtime || !Number.isFinite(calorieGoal) || calorieGoal <= 0 || !Number.isFinite(pending.entry.calories) || pending.entry.calories <= 0) return false;
  const entryTime = Date.parse(pending.entry.recordedAt);
  return findLargeLateMeals(tracking, calorieGoal, bedtime, pending).some(({ date, startedAt }) => {
    const timeSinceMealStart = entryTime - startedAt;
    const existing = log[date]?.largeMealBeforeSleep;
    return timeSinceMealStart >= 0 && timeSinceMealStart <= MEAL_WINDOW_MS && (!existing || existing.source === 'journal');
  });
}
