import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook, waitFor } from '@testing-library/react-native';

import { willLogLargeMealForEntry } from '@/src/context/storage/lifeStyle/largeMealLifeStyle';
import { useLifeStyleStorage } from '@/src/context/storage/lifeStyle/useLifeStyleStorage';
import { addNutritionEntryToTracking } from '@/src/context/storage/nutrition/nutritionStorage';
import type { DailyNutritionTracking, NutritionEntry } from '@/src/context/storage/nutrition/nutritionTypes';
import type { TrainingLogEntry } from '@/src/context/storage/training/trainingTypes';
import { toDateKey } from '@/utils/dateUtils';

const date = '2026-10-15';
beforeEach(async () => {
  await AsyncStorage.clear();
});

function nutritionAt(mealDate: string, entries: { time: string; calories: number; type: NutritionEntry['type'] }[]) {
  return entries.reduce<DailyNutritionTracking>(
    (tracking, { time, calories, type }, index) =>
      addNutritionEntryToTracking(tracking, mealDate, {
        id: String(index),
        type,
        name: type,
        recordedAt: new Date(`${mealDate}T${time}:00`).toISOString(),
        calories,
        protein: 0,
        carbohydrates: 0,
        fat: 0,
        fiber: 0,
      }),
    {}
  );
}

it('requests the popup only when the added entry belongs to a qualifying late meal', () => {
  const tracking = nutritionAt(date, [{ time: '20:00', calories: 500, type: 'meal' }]);
  const dessert = { ...nutritionAt(date, [{ time: '20:45', calories: 150, type: 'food' }])[date].entries[0], id: 'dessert' };
  expect(willLogLargeMealForEntry({}, tracking, { date, entry: dessert }, 2000, '23:00')).toBe(true);

  const later = { ...dessert, recordedAt: new Date(`${date}T21:01:00`).toISOString() };
  expect(willLogLargeMealForEntry({}, tracking, { date, entry: later }, 2000, '23:00')).toBe(false);
  expect(willLogLargeMealForEntry({}, tracking, { date, entry: dessert }, 2000, '23:30')).toBe(false);

  const manualNo = { [date]: { largeMealBeforeSleep: { value: false, recordedAt: dessert.recordedAt } } };
  expect(willLogLargeMealForEntry(manualNo, tracking, { date, entry: dessert }, 2000, '23:00')).toBe(false);
});

it('checks an edited meal at its new time without counting its old entry', () => {
  const earlier = nutritionAt(date, [{ time: '18:00', calories: 650, type: 'meal' }]);
  const moved = { ...earlier[date].entries[0], recordedAt: new Date(`${date}T21:00:00`).toISOString() };
  expect(willLogLargeMealForEntry({}, earlier, { date, entry: moved }, 2000, '23:00')).toBe(true);
  expect(willLogLargeMealForEntry({}, earlier, { date, entry: moved }, 2000, '17:59')).toBe(false);

  const smallMeal = nutritionAt(date, [{ time: '20:00', calories: 350, type: 'meal' }]);
  const movedSmallMeal = { ...smallMeal[date].entries[0], recordedAt: new Date(`${date}T20:30:00`).toISOString() };
  expect(willLogLargeMealForEntry({}, smallMeal, { date, entry: movedSmallMeal }, 2000, '23:00')).toBe(false);
});

it('logs a late meal when dessert brings it over 30% and clears the automatic tag when dessert is removed', async () => {
  const { result } = await renderHook(useLifeStyleStorage);
  await waitFor(() => expect(result.current.lifeStyleLoading).toBe(false));
  const dinner = { time: '20:00', calories: 550, type: 'meal' as const };
  const dessert = { time: '21:00', calories: 30, type: 'food' as const };
  const drink = { time: '20:00', calories: 30, type: 'drink' as const };
  await act(async () => {
    await result.current.syncLargeMealTag(nutritionAt(date, [dessert, drink, dinner]), 2000, '23:00');
  });
  expect(result.current.lifeStyleLog[date].largeMealBeforeSleep).toMatchObject({ value: true, source: 'journal' });
  expect(JSON.parse((await AsyncStorage.getItem(`lifeStyleLog:${date}`))!).largeMealBeforeSleep.value).toBe(true);

  await act(async () => {
    await result.current.syncLargeMealTag(nutritionAt(date, [drink, dinner]), 2000, '23:00');
  });
  expect(result.current.lifeStyleLog[date]).toBeUndefined();
});

it('uses a strict calorie threshold and one hour from the first item', async () => {
  const { result } = await renderHook(useLifeStyleStorage);
  await waitFor(() => expect(result.current.lifeStyleLoading).toBe(false));
  const dinner = { time: '20:00', calories: 500, type: 'meal' as const };
  await act(async () => {
    await result.current.syncLargeMealTag(
      nutritionAt(date, [dinner, { time: '20:45', calories: 100, type: 'food' }, { time: '21:15', calories: 100, type: 'food' }]),
      2000,
      '23:00'
    );
  });
  expect(result.current.lifeStyleLog[date]).toBeUndefined();

  await act(async () => {
    await result.current.syncLargeMealTag(
      nutritionAt(date, [
        { ...dinner, time: '19:59', calories: 700 },
        { time: '20:15', calories: 100, type: 'food' },
      ]),
      2000,
      '23:00'
    );
  });
  expect(result.current.lifeStyleLog[date]).toBeUndefined();
});

it('counts dessert across midnight and preserves a manual lifestyle answer', async () => {
  const { result } = await renderHook(useLifeStyleStorage);
  await waitFor(() => expect(result.current.lifeStyleLoading).toBe(false));
  const tracking = {
    ...nutritionAt(date, [{ time: '23:40', calories: 500, type: 'meal' }]),
    ...nutritionAt('2026-10-16', [{ time: '00:20', calories: 150, type: 'food' }]),
  };
  await act(async () => {
    await result.current.syncLargeMealTag(tracking, 2000, '01:00');
  });
  expect(result.current.lifeStyleLog[date]?.largeMealBeforeSleep?.value).toBe(true);
  expect(result.current.lifeStyleLog['2026-10-16']).toBeUndefined();
  await act(async () => {
    await result.current.logLifeStyleEntry(date, 'largeMealBeforeSleep', false);
    await result.current.syncLargeMealTag(tracking, 2000, '01:00');
  });
  expect(result.current.lifeStyleLog[date]?.largeMealBeforeSleep?.value).toBe(false);
});

it('logs a large meal after bedtime across midnight on the day it was eaten', async () => {
  const { result } = await renderHook(useLifeStyleStorage);
  await waitFor(() => expect(result.current.lifeStyleLoading).toBe(false));
  await act(async () => {
    await result.current.syncLargeMealTag(nutritionAt(date, [{ time: '02:00', calories: 650, type: 'meal' }]), 2000, '23:00');
  });
  expect(result.current.lifeStyleLog[date]?.largeMealBeforeSleep?.value).toBe(true);
  await act(async () => {
    await result.current.syncLargeMealTag(nutritionAt(date, [{ time: '02:01', calories: 650, type: 'meal' }]), 2000, '23:00');
  });
  expect(result.current.lifeStyleLog[date]?.largeMealBeforeSleep).toBeUndefined();
});

it('persists the bedtime tag when coffee is moved from morning to evening', async () => {
  const { result } = await renderHook(useLifeStyleStorage);
  await waitFor(() => expect(result.current.lifeStyleLoading).toBe(false));
  const coffee = { id: 'coffee', type: 'coffee' as const, name: 'Coffee', source: 'manual' as const, recordedAt: new Date(2026, 9, 15, 8).toISOString() };
  await act(async () => {
    await result.current.syncDrinkTags({ [date]: [coffee] }, '23:00');
  });
  expect(result.current.lifeStyleLog[date].caffeineBeforeSleep).toBeUndefined();
  const eveningCoffee = { ...coffee, recordedAt: new Date(2026, 9, 15, 20, 51).toISOString() };
  await act(async () => {
    await result.current.syncDrinkTags({ [date]: [eveningCoffee] });
  });
  expect(result.current.lifeStyleLog[date].caffeineBeforeSleep?.value).toBe(true);
  expect(JSON.parse((await AsyncStorage.getItem(`lifeStyleLog:${date}`))!).caffeineBeforeSleep.value).toBe(true);
});

it('persists automatic coffee tags and removes them when the drink is deleted', async () => {
  const { result } = await renderHook(useLifeStyleStorage);
  await waitFor(() => expect(result.current.lifeStyleLoading).toBe(false));
  await act(async () => {
    await result.current.syncDrinkTags(
      { [date]: [{ id: 'coffee', type: 'coffee', name: 'Coffee', source: 'manual', recordedAt: new Date(2026, 9, 15, 18).toISOString() }] },
      '22:00'
    );
  });
  expect(result.current.lifeStyleLog[date].caffeineBeforeSleep?.value).toBe(true);
  expect(JSON.parse((await AsyncStorage.getItem(`lifeStyleLog:${date}`))!).caffeine.value).toBe(true);
  await act(async () => {
    await result.current.syncDrinkTags({}, '22:00');
  });
  expect(result.current.lifeStyleLog[date]).toBeUndefined();
  expect(await AsyncStorage.getItem(`lifeStyleLog:${date}`)).toBeNull();
});

it('stores concurrent answers independently of plans and habit target logs', async () => {
  const { result, unmount } = await renderHook(useLifeStyleStorage);
  await waitFor(() => expect(result.current.lifeStyleLoading).toBe(false));
  await act(async () => {
    await Promise.all([
      result.current.logLifeStyleEntry(date, 'dimmedLights', true),
      result.current.logLifeStyleEntry(date, 'calmActivity', false),
      result.current.logLifeStyleEntry(date, 'reducedScreens', false),
    ]);
  });
  expect(result.current.lifeStyleLog[date]).toMatchObject({ dimmedLights: { value: true }, calmActivity: { value: false }, reducedScreens: { value: false } });
  expect(await AsyncStorage.getItem('dailyHabitTracking:' + date)).toBeNull();
  expect(JSON.parse((await AsyncStorage.getItem('lifeStyleLog:' + date))!)).toEqual(result.current.lifeStyleLog[date]);
  await unmount();
  const restored = await renderHook(useLifeStyleStorage);
  await waitFor(() => expect(restored.result.current.lifeStyleLog[date]?.calmActivity?.value).toBe(false));
});

it('persists synced exercise answers and preserves a manual correction on later syncs', async () => {
  const { result } = await renderHook(useLifeStyleStorage);
  await waitFor(() => expect(result.current.lifeStyleLoading).toBe(false));
  const now = new Date();
  const today = toDateKey(now);
  const entry = { date: today, value: true, recordedAt: now.toISOString() };
  await act(async () => {
    await result.current.syncExerciseBeforeSleep([entry]);
  });
  expect(JSON.parse((await AsyncStorage.getItem(`lifeStyleLog:${today}`))!).intenseExerciseBeforeSleep).toEqual({
    value: true,
    recordedAt: entry.recordedAt,
    source: 'wearable',
  });

  await act(async () => {
    await result.current.logLifeStyleEntry(today, 'intenseExerciseBeforeSleep', false);
    await result.current.syncExerciseBeforeSleep([entry]);
  });
  expect(result.current.lifeStyleLog[today].intenseExerciseBeforeSleep?.value).toBe(false);
});

it('skips previously synced exercise and updates today only for a newer sample', async () => {
  const { result } = await renderHook(useLifeStyleStorage);
  await waitFor(() => expect(result.current.lifeStyleLoading).toBe(false));
  const now = new Date();
  now.setHours(18, 0, 0, 0);
  const today = toDateKey(now);
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const entries = [yesterday, now].map(day => ({
    date: toDateKey(day),
    value: true,
    recordedAt: day.toISOString(),
  }));

  await act(async () => {
    await result.current.syncExerciseBeforeSleep(entries);
    await result.current.syncExerciseBeforeSleep(entries.map(entry => ({ ...entry, value: false })));
  });

  expect(result.current.lifeStyleLog[toDateKey(yesterday)].intenseExerciseBeforeSleep?.value).toBe(true);
  expect(result.current.lifeStyleLog[today].intenseExerciseBeforeSleep?.value).toBe(true);

  const newerSamples = entries.map(entry => ({
    ...entry,
    value: false,
    recordedAt: new Date(Date.parse(entry.recordedAt) + 60_000).toISOString(),
  }));
  await act(async () => {
    await result.current.syncExerciseBeforeSleep(newerSamples);
  });

  expect(result.current.lifeStyleLog[toDateKey(yesterday)].intenseExerciseBeforeSleep?.value).toBe(true);
  expect(result.current.lifeStyleLog[today]?.intenseExerciseBeforeSleep).toBeUndefined();
});

it('recalculates today’s wearable answer from its saved timestamp when bedtime changes', async () => {
  const { result } = await renderHook(useLifeStyleStorage);
  await waitFor(() => expect(result.current.lifeStyleLoading).toBe(false));
  const exercise = new Date();
  exercise.setHours(18, 0, 0, 0);
  const today = toDateKey(exercise);
  const yesterday = new Date(exercise);
  yesterday.setDate(exercise.getDate() - 1);
  const yesterdayKey = toDateKey(yesterday);

  await act(async () => {
    await result.current.syncExerciseBeforeSleep([
      { date: yesterdayKey, value: true, recordedAt: yesterday.toISOString() },
      { date: today, value: true, recordedAt: exercise.toISOString() },
    ]);
    await result.current.updateExerciseBeforeSleep('23:00', {});
  });
  expect(result.current.lifeStyleLog[today]?.intenseExerciseBeforeSleep).toBeUndefined();
  expect(result.current.lifeStyleLog[yesterdayKey].intenseExerciseBeforeSleep?.value).toBe(true);
  expect(JSON.parse((await AsyncStorage.getItem(`lifeStyleLog:${today}`))!).intenseExerciseBeforeSleep.value).toBe(false);

  await act(async () => {
    await result.current.updateExerciseBeforeSleep('22:00', {});
  });
  expect(result.current.lifeStyleLog[today].intenseExerciseBeforeSleep?.value).toBe(true);

  await act(async () => {
    await result.current.logLifeStyleEntry(today, 'intenseExerciseBeforeSleep', false);
    await result.current.updateExerciseBeforeSleep('22:00', {});
  });
  expect(result.current.lifeStyleLog[today].intenseExerciseBeforeSleep?.value).toBe(false);
});

it('removes the automatic exercise answer after the qualifying workout is removed or downgraded', async () => {
  const { result } = await renderHook(useLifeStyleStorage);
  await waitFor(() => expect(result.current.lifeStyleLoading).toBe(false));
  const end = new Date();
  end.setHours(19, 0, 0, 0);
  const today = toDateKey(end);
  const recordedAt = end.toISOString();
  const training: TrainingLogEntry = {
    id: 'workout',
    date: today,
    activityType: 'gym',
    durationMinutes: 30,
    createdAt: recordedAt,
    endTime: recordedAt,
    intensity: 'intense',
  };

  await act(async () => {
    await result.current.syncExerciseBeforeSleep([{ date: today, value: false, recordedAt: new Date(end.getTime() - 7 * 3_600_000).toISOString() }]);
    await result.current.updateExerciseBeforeSleep('22:00', { [today]: [training] });
  });
  expect(result.current.lifeStyleLog[today].intenseExerciseBeforeSleep).toMatchObject({ source: 'training', value: true });

  await act(async () => {
    await result.current.updateExerciseBeforeSleep('22:00', { [today]: [{ ...training, intensity: 'high' }] });
  });
  expect(result.current.lifeStyleLog[today].intenseExerciseBeforeSleep?.value).toBe(true);

  await act(async () => {
    await result.current.logLifeStyleEntry(today, 'dimmedLights', true);
    await result.current.updateExerciseBeforeSleep('22:00', {});
  });
  expect(result.current.lifeStyleLog[today].intenseExerciseBeforeSleep).toBeUndefined();
  expect(result.current.lifeStyleLog[today].dimmedLights?.value).toBe(true);
  await act(async () => {
    await result.current.updateExerciseBeforeSleep('22:00', { [today]: [training] });
    await result.current.updateExerciseBeforeSleep('22:00', { [today]: [{ ...training, intensity: 'moderate' }] });
  });
  expect(result.current.lifeStyleLog[today].intenseExerciseBeforeSleep).toBeUndefined();
});

it('distinguishes No from an unanswered item and can remove entries and clear the log', async () => {
  const { result } = await renderHook(useLifeStyleStorage);
  await waitFor(() => expect(result.current.lifeStyleLoading).toBe(false));
  await act(async () => {
    await result.current.logLifeStyleEntry(date, 'dimmedLights', false);
  });
  expect(result.current.lifeStyleLog[date].dimmedLights?.value).toBe(false);
  expect(result.current.lifeStyleLog[date].calmActivity).toBeUndefined();
  await act(async () => {
    await result.current.removeLifeStyleEntry(date, 'dimmedLights');
  });
  expect(result.current.lifeStyleLog[date]).toBeUndefined();
  expect(await AsyncStorage.getItem('lifeStyleLog:' + date)).toBeNull();
  await act(async () => {
    await result.current.logLifeStyleEntry(date, 'calmActivity', true);
    await result.current.clearLifeStyleLog();
  });
  expect(result.current.lifeStyleLog).toEqual({});
  expect(await AsyncStorage.getItem('lifeStyleLog:' + date)).toBeNull();
});

it('does not publish failed writes and allows retrying without losing other entries', async () => {
  const { result } = await renderHook(useLifeStyleStorage);
  await waitFor(() => expect(result.current.lifeStyleLoading).toBe(false));
  const failingWrite = jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('Storage unavailable'));
  await act(async () => {
    await expect(result.current.logLifeStyleEntry(date, 'dimmedLights', true)).rejects.toThrow('Storage unavailable');
  });
  expect(result.current.lifeStyleLog).toEqual({});
  failingWrite.mockRestore();
  await act(async () => {
    await result.current.logLifeStyleEntry(date, 'dimmedLights', false);
  });
  expect(result.current.lifeStyleLog[date].dimmedLights?.value).toBe(false);
});
