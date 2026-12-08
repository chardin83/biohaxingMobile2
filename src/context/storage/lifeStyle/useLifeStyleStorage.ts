import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { LIFE_STYLE_ITEMS, type LifeStyleId } from '@/constants/lifeStyle';
import type { ClockTime } from '@/types/ClockTime';
import { toDateKey } from '@/utils/dateUtils';

import type { DailyDrinkTracking } from '../drinks/drinkTypes';
import type { DailyNutritionTracking } from '../nutrition/nutritionTypes';
import type { DailyTrainingTracking } from '../training/trainingTypes';
import { syncAlcoholLifeStyle } from './alcoholLifeStyle';
import { syncCaffeineLifeStyle } from './caffeineLifeStyle';
import { syncLargeMealLifeStyle } from './largeMealLifeStyle';
import { clearLifeStyleStorage, getLifeStyleLog, saveLifeStyleDay } from './lifeStyleStorage';
import type { LifeStyleLog, SyncedExerciseBeforeSleep } from './lifeStyleTypes';
import { getVisibleLifeStyleLog, getWearableExerciseAnswer, mergeExerciseAnswers, updateExerciseBeforeSleepForDay } from './trainingLifeStyle';

export type LifeStyleStorageValue = {
  lifeStyleLog: LifeStyleLog;
  lifeStyleLoading: boolean;
  lifeStyleError?: string;
  logLifeStyleEntry: (date: string, id: LifeStyleId, value: boolean) => Promise<void>;
  syncExerciseBeforeSleep: (entries: readonly SyncedExerciseBeforeSleep[]) => Promise<void>;
  removeLifeStyleEntry: (date: string, id: LifeStyleId) => Promise<void>;
  clearLifeStyleLog: () => Promise<void>;
};

export function useLifeStyleStorage() {
  const [lifeStyleLog, setLifeStyleLog] = useState<LifeStyleLog>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string>();
  const current = useRef<LifeStyleLog>({});
  const queue = useRef<Promise<void>>(Promise.resolve());
  const enqueue = useCallback((operation: () => Promise<void>) => {
    const result = queue.current.then(operation);
    queue.current = result.catch(() => undefined);
    return result;
  }, []);
  const publish = useCallback((log: LifeStyleLog) => {
    current.current = log;
    setLifeStyleLog(getVisibleLifeStyleLog(log));
    setError(undefined);
  }, []);

  const saveChangedDays = useCallback(async (next: LifeStyleLog) => {
    const previous = current.current;
    if (next === previous) return;

    const dates = [...new Set([...Object.keys(previous), ...Object.keys(next)])]
      .filter(date => next[date] !== previous[date]);
    const results = await Promise.allSettled(dates.map(date => saveLifeStyleDay(date, next[date] ?? {})));
    const updated = { ...previous };
    results.forEach((result, index) => {
      if (result.status !== 'fulfilled') return;
      const date = dates[index];
      if (next[date]) updated[date] = next[date];
      else delete updated[date];
    });
    if (results.some(result => result.status === 'fulfilled')) publish(updated);

    const failure = results.find(result => result.status === 'rejected');
    if (failure?.status === 'rejected') throw failure.reason;
  }, [publish]);

  useEffect(() => {
    enqueue(async () => publish(await getLifeStyleLog()))
      .catch(() => setError('lifeStyle.loadError'))
      .finally(() => setIsLoading(false));
  }, [enqueue, publish]);

  const logEntry = useCallback(
    (date: string, id: LifeStyleId, value: boolean) =>
      enqueue(async () => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Object.hasOwn(LIFE_STYLE_ITEMS, id) || typeof value !== 'boolean') throw new Error('Invalid lifestyle entry');
        const day = { ...current.current[date], [id]: { value, recordedAt: new Date().toISOString() } };
        await saveLifeStyleDay(date, day);
        publish({ ...current.current, [date]: day });
      }),
    [enqueue, publish]
  );

  const syncExerciseBeforeSleep = useCallback(
    (entries: readonly SyncedExerciseBeforeSleep[]) =>
      enqueue(async () => {
        const today = toDateKey(new Date());
        const next = { ...current.current };
        for (const { date, value, recordedAt } of entries) {
          const existing = next[date]?.intenseExerciseBeforeSleep;
          if (existing && existing.source !== 'wearable' && existing.source !== 'training') continue;
          const previous = getWearableExerciseAnswer(existing);
          if (previous && (date < today || Date.parse(recordedAt) <= Date.parse(previous.recordedAt))) continue;

          next[date] = {
            ...next[date],
            intenseExerciseBeforeSleep: mergeExerciseAnswers({ value, recordedAt }, existing?.trainingAnswer, existing?.trainingTimes),
          };
        }
        await saveChangedDays(next);
      }),
    [enqueue, saveChangedDays]
  );

  const removeEntry = useCallback(
    (date: string, id: LifeStyleId) =>
      enqueue(async () => {
        const day = { ...current.current[date] };
        delete day[id];
        await saveLifeStyleDay(date, day);
        const next = { ...current.current };
        if (Object.keys(day).length) next[date] = day;
        else delete next[date];
        publish(next);
      }),
    [enqueue, publish]
  );

  const updateExerciseBeforeSleep = useCallback(
    (bedtime: ClockTime, training: DailyTrainingTracking) =>
      enqueue(() => {
        const today = toDateKey(new Date());
        const next = { ...current.current };
        for (const date of new Set([...Object.keys(training), ...Object.keys(next), today])) {
          const day = updateExerciseBeforeSleepForDay(next[date], training[date] ?? [], bedtime, date === today);
          if (day) next[date] = day;
          else delete next[date];
        }
        return saveChangedDays(next);
      }),
    [enqueue, saveChangedDays]
  );

  const clearLog = useCallback(
    () =>
      enqueue(async () => {
        await clearLifeStyleStorage();
        publish({});
      }),
    [enqueue, publish]
  );

  const syncDrinkTags = useCallback((drinks: DailyDrinkTracking, bedtime?: ClockTime) => enqueue(() => {
    const next = syncAlcoholLifeStyle(syncCaffeineLifeStyle(current.current, drinks, bedtime), drinks, bedtime);
    return saveChangedDays(next);
  }), [enqueue, saveChangedDays]);

  const syncLargeMealTag = useCallback((nutrition: DailyNutritionTracking, calorieGoal: number, bedtime?: ClockTime) =>
    enqueue(() => saveChangedDays(syncLargeMealLifeStyle(current.current, nutrition, calorieGoal, bedtime))),
  [enqueue, saveChangedDays]);

  return useMemo(
    () => ({
      lifeStyleLog,
      lifeStyleLoading: isLoading,
      lifeStyleError: error,
      logLifeStyleEntry: logEntry,
      syncExerciseBeforeSleep,
      updateExerciseBeforeSleep,
      removeLifeStyleEntry: removeEntry,
      clearLifeStyleLog: clearLog,
      syncDrinkTags,
      syncLargeMealTag,
    }),
    [lifeStyleLog, isLoading, error, logEntry, syncExerciseBeforeSleep, updateExerciseBeforeSleep, removeEntry, clearLog, syncDrinkTags, syncLargeMealTag]
  );
}
