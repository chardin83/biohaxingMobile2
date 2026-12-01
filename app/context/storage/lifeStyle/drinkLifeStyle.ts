import type { LifeStyleId } from '@/constants/lifeStyle';
import type { ClockTime } from '@/types/ClockTime';
import { DEFAULT_BEDTIME, getHoursFromBedtime } from '@/utils/sleepTimeUtils';

import type { DailyDrinkTracking, DrinkEntry } from '../drinks/drinkTypes';
import type { LifeStyleDay, LifeStyleLog } from './lifeStyleTypes';

function syncDrinkTag(day: LifeStyleDay, id: LifeStyleId, entries: DrinkEntry[]): LifeStyleDay {
  const current = day[id];
  const latest = entries.reduce<DrinkEntry | undefined>(
    (previous, entry) => (!previous || entry.recordedAt > previous.recordedAt ? entry : previous),
    undefined
  );
  if (!latest) {
    if (current?.source !== 'journal') return day;
    const updated = { ...day };
    delete updated[id];
    return updated;
  }
  if (current?.value === true && current.source === 'journal' && current.recordedAt === latest.recordedAt) return day;
  return { ...day, [id]: { value: true, recordedAt: latest.recordedAt, source: 'journal' } };
}

export function syncDrinkLifeStyle(
  log: LifeStyleLog, drinks: DailyDrinkTracking,
  options: { matches: (entry: DrinkEntry) => boolean; tag: LifeStyleId; bedtimeTag: LifeStyleId; thresholdHours: number },
  bedtime: ClockTime = DEFAULT_BEDTIME
): LifeStyleLog {
  let next = log;
  const dates = new Set([...Object.keys(log), ...Object.keys(drinks)]);
  for (const date of dates) {
    const matchingDrinks = (drinks[date] ?? []).filter(options.matches);
    const closeToBedtime = matchingDrinks.filter(entry => getHoursFromBedtime(entry.recordedAt, bedtime) < options.thresholdHours);
    const drinkDay = syncDrinkTag(log[date] ?? {}, options.tag, matchingDrinks);
    const day = syncDrinkTag(drinkDay, options.bedtimeTag, closeToBedtime);
    if (day === log[date] || (!log[date] && !Object.keys(day).length)) continue;
    if (next === log) next = { ...log };
    if (Object.keys(day).length) next[date] = day;
    else delete next[date];
  }
  return next;
}
