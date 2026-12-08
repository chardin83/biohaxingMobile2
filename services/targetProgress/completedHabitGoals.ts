import type { DailyHabitTracking } from '@/src/context/storage/habits/habitTypes';
import { tips } from '@/locales/tips';

import { getTargetDates } from './dateRange';

export function getCompletedHabitGoals(tracking: DailyHabitTracking, date: string): Array<{ tipId: string; trackingKey: string }> {
  const dayTracking = tracking[date];
  if (!dayTracking) return [];
  const earlierWeekDates = getTargetDates(date, 'weekly').filter(candidate => candidate < date);
  return tips.flatMap(tip =>
    (tip.habitTargets ?? []).flatMap(target => {
      const { trackingKey } = target;
      const entry = dayTracking[trackingKey];
      if (!entry) return [];
      const amount = entry.targetAmount ?? target.amount;
      let completed = entry.isFulfilled ?? (target.inputMode !== 'automatic' && entry.value >= amount);
      if (tip.targetPeriod === 'weekly' && entry.isFulfilled === undefined) {
        const previous = earlierWeekDates.reduce((total, earlierDate) => total + (tracking[earlierDate]?.[trackingKey]?.value ?? 0), 0);
        completed = previous < amount && previous + entry.value >= amount;
      }
      return completed ? [{ tipId: tip.id, trackingKey }] : [];
    })
  );
}
