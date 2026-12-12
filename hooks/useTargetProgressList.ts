import { useMemo } from 'react';

import { getTargetProgress } from '@/services/targetProgress/targetProgressService';
import type { TargetDefinition, TargetProgress } from '@/services/targetProgress/targetProgressTypes';
import { useStorage } from '@/src/context/StorageContext';

export const useTargetProgressList = <T extends TargetDefinition>(
  targets: T[],
  selectedDate: string
): Array<
  T & {
    progress: TargetProgress;
  }
> => {
  const { dailyNutritionTracking, weeklyNutritionTracking, dailyTrainingTracking, dailyHabitTracking, takenDates, lifeStyleLog } = useStorage();

  return useMemo(() => {
    const storage = {
      lifeStyleLog,
      dailyNutritionTracking,
      weeklyNutritionTracking,
      dailyTrainingTracking,
      dailyHabitTracking,
      takenDates,
    };

    return targets.map(target => ({
      ...target,

      progress: getTargetProgress({
        target,
        selectedDate,
        storage,
      }),
    }));
  }, [targets, selectedDate, dailyNutritionTracking, weeklyNutritionTracking, dailyTrainingTracking, dailyHabitTracking, takenDates, lifeStyleLog]);
};
