import type { DailyTrainingTracking } from '@/app/context/storage/training/trainingTypes';
import { resolveTrainingEntryIntensity } from '@/utils/trainingIntensity';
import { getHighIntensityMinutes } from '@/utils/trainingMetrics';

import { getTargetDates } from './dateRange';
import type { TrainingTargetDefinition } from './targetProgressTypes';

export const resolveTrainingTarget = ({
  target,
  selectedDate,
  dailyTrainingTracking,
}: {
  target: TrainingTargetDefinition;
  selectedDate: string;
  dailyTrainingTracking: DailyTrainingTracking;
}): number => {
  const dates = getTargetDates(selectedDate, target.period).filter(date => !target.startDate || date >= target.startDate);

  const entries = dates.flatMap(date => dailyTrainingTracking[date] ?? []);

  const matchingEntries = entries.filter(entry => target.activityTypes.includes(entry.activityType));

  switch (target.unit) {
    case 'sessions':
      return matchingEntries.length;

    case 'minutes':
      if (target.trackingKey === 'vigorous_activity_minutes') {
        return getHighIntensityMinutes(matchingEntries.map(resolveTrainingEntryIntensity)) ?? 0;
      }
      return matchingEntries.reduce((total, entry) => total + entry.durationMinutes, 0);

    case 'km':
      return matchingEntries.reduce((total, entry) => total + (entry.distanceKm ?? 0), 0);

    default:
      return 0;
  }
};
