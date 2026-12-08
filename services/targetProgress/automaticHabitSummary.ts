import type { DailyHabitTracking } from '@/src/context/storage/habits/habitTypes';

export function getAutomaticHabitGoalKeys(tracking: DailyHabitTracking): Set<string> {
  const fulfilled = new Set<string>();
  for (const [date, entries] of Object.entries(tracking)) {
    for (const [key, entry] of Object.entries(entries)) {
      if (entry.sourceRevision && entry.isFulfilled === true) fulfilled.add(`${date}|${key}`);
    }
  }
  return fulfilled;
}

export function countNewAutomaticHabitGoals(tracking: DailyHabitTracking, previousGoals: ReadonlySet<string>): number {
  return getNewAutomaticHabitGoalsByDay(tracking, previousGoals).reduce((total, day) => total + day.count, 0);
}

export type GoalProgressDay = { date: string; count: number };

export function getNewAutomaticHabitGoalsByDay(tracking: DailyHabitTracking, previousGoals: ReadonlySet<string>): GoalProgressDay[] {
  const counts = new Map<string, number>();
  for (const key of getAutomaticHabitGoalKeys(tracking)) {
    if (previousGoals.has(key)) continue;
    const date = key.slice(0, key.indexOf('|'));
    counts.set(date, (counts.get(date) ?? 0) + 1);
  }
  return [...counts].sort(([first], [second]) => second.localeCompare(first)).map(([date, count]) => ({ date, count }));
}
