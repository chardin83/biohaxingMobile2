import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook, waitFor } from '@testing-library/react-native';

import { useLifeStyleStorage } from '@/app/context/storage/lifeStyle/useLifeStyleStorage';
import type { TrainingLogEntry } from '@/app/context/storage/training/trainingTypes';
import { toDateKey } from '@/utils/dateUtils';

const date = '2026-10-15';
beforeEach(async () => { await AsyncStorage.clear(); });

it('persists the bedtime tag when coffee is moved from morning to evening', async () => {
  const { result } = renderHook(useLifeStyleStorage);
  await waitFor(() => expect(result.current.lifeStyleLoading).toBe(false));
  const coffee = { id: 'coffee', type: 'coffee' as const, name: 'Coffee', source: 'manual' as const, recordedAt: new Date(2026, 9, 15, 8).toISOString() };
  await act(async () => { await result.current.syncDrinkTags({ [date]: [coffee] }, '23:00'); });
  expect(result.current.lifeStyleLog[date].caffeineBeforeSleep).toBeUndefined();
  const eveningCoffee = { ...coffee, recordedAt: new Date(2026, 9, 15, 20, 51).toISOString() };
  await act(async () => { await result.current.syncDrinkTags({ [date]: [eveningCoffee] }); });
  expect(result.current.lifeStyleLog[date].caffeineBeforeSleep?.value).toBe(true);
  expect(JSON.parse((await AsyncStorage.getItem(`lifeStyleLog:${date}`))!).caffeineBeforeSleep.value).toBe(true);
});

it('persists automatic coffee tags and removes them when the drink is deleted', async () => {
  const { result } = renderHook(useLifeStyleStorage);
  await waitFor(() => expect(result.current.lifeStyleLoading).toBe(false));
  await act(async () => {
    await result.current.syncDrinkTags({ [date]: [{ id: 'coffee', type: 'coffee', name: 'Coffee', source: 'manual', recordedAt: new Date(2026, 9, 15, 18).toISOString() }] }, '22:00');
  });
  expect(result.current.lifeStyleLog[date].caffeineBeforeSleep?.value).toBe(true);
  expect(JSON.parse((await AsyncStorage.getItem(`lifeStyleLog:${date}`))!).caffeine.value).toBe(true);
  await act(async () => { await result.current.syncDrinkTags({}, '22:00'); });
  expect(result.current.lifeStyleLog[date]).toBeUndefined();
  expect(await AsyncStorage.getItem(`lifeStyleLog:${date}`)).toBeNull();
});

it('stores concurrent answers independently of plans and habit target logs', async () => {
  const { result, unmount } = renderHook(useLifeStyleStorage);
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
  unmount();
  const restored = renderHook(useLifeStyleStorage);
  await waitFor(() => expect(restored.result.current.lifeStyleLog[date]?.calmActivity?.value).toBe(false));
});

it('persists synced exercise answers and preserves a manual correction on later syncs', async () => {
  const { result } = renderHook(useLifeStyleStorage);
  await waitFor(() => expect(result.current.lifeStyleLoading).toBe(false));
  const now = new Date();
  const today = toDateKey(now);
  const entry = { date: today, value: true, recordedAt: now.toISOString() };
  await act(async () => { await result.current.syncExerciseBeforeSleep([entry]); });
  expect(JSON.parse((await AsyncStorage.getItem(`lifeStyleLog:${today}`))!).intenseExerciseBeforeSleep)
    .toEqual({ value: true, recordedAt: entry.recordedAt, source: 'wearable' });

  await act(async () => {
    await result.current.logLifeStyleEntry(today, 'intenseExerciseBeforeSleep', false);
    await result.current.syncExerciseBeforeSleep([entry]);
  });
  expect(result.current.lifeStyleLog[today].intenseExerciseBeforeSleep?.value).toBe(false);
});

it('skips previously synced exercise and updates today only for a newer sample', async () => {
  const { result } = renderHook(useLifeStyleStorage);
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
  await act(async () => { await result.current.syncExerciseBeforeSleep(newerSamples); });

  expect(result.current.lifeStyleLog[toDateKey(yesterday)].intenseExerciseBeforeSleep?.value).toBe(true);
  expect(result.current.lifeStyleLog[today].intenseExerciseBeforeSleep?.value).toBe(false);
});

it('recalculates today’s wearable answer from its saved timestamp when bedtime changes', async () => {
  const { result } = renderHook(useLifeStyleStorage);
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
  expect(result.current.lifeStyleLog[today].intenseExerciseBeforeSleep?.value).toBe(false);
  expect(result.current.lifeStyleLog[yesterdayKey].intenseExerciseBeforeSleep?.value).toBe(true);
  expect(JSON.parse((await AsyncStorage.getItem(`lifeStyleLog:${today}`))!).intenseExerciseBeforeSleep.value).toBe(false);

  await act(async () => {
    await result.current.logLifeStyleEntry(today, 'intenseExerciseBeforeSleep', false);
    await result.current.updateExerciseBeforeSleep('22:00', {});
  });
  expect(result.current.lifeStyleLog[today].intenseExerciseBeforeSleep?.value).toBe(false);
});

it('counts manual intense and high intensity sessions and restores the wearable answer after edits', async () => {
  const { result } = renderHook(useLifeStyleStorage);
  await waitFor(() => expect(result.current.lifeStyleLoading).toBe(false));
  const end = new Date();
  end.setHours(19, 0, 0, 0);
  const today = toDateKey(end);
  const recordedAt = end.toISOString();
  const training: TrainingLogEntry = {
    id: 'workout', date: today, activityType: 'gym', durationMinutes: 30,
    createdAt: recordedAt, endTime: recordedAt, intensity: 'intense',
  };

  await act(async () => {
    await result.current.syncExerciseBeforeSleep([{ date: today, value: false, recordedAt: new Date(end.getTime() + 4 * 3_600_000).toISOString() }]);
    await result.current.updateExerciseBeforeSleep('22:00', { [today]: [training] });
  });
  expect(result.current.lifeStyleLog[today].intenseExerciseBeforeSleep).toMatchObject({ source: 'training', value: true });

  await act(async () => {
    await result.current.updateExerciseBeforeSleep('22:00', { [today]: [{ ...training, intensity: 'high' }] });
  });
  expect(result.current.lifeStyleLog[today].intenseExerciseBeforeSleep?.value).toBe(true);

  await act(async () => {
    await result.current.updateExerciseBeforeSleep('22:00', { [today]: [{ ...training, intensity: 'moderate' }] });
  });
  expect(result.current.lifeStyleLog[today].intenseExerciseBeforeSleep).toMatchObject({ source: 'wearable', value: false });
});

it('distinguishes No from an unanswered item and can remove entries and clear the log', async () => {
  const { result } = renderHook(useLifeStyleStorage);
  await waitFor(() => expect(result.current.lifeStyleLoading).toBe(false));
  await act(async () => { await result.current.logLifeStyleEntry(date, 'dimmedLights', false); });
  expect(result.current.lifeStyleLog[date].dimmedLights?.value).toBe(false);
  expect(result.current.lifeStyleLog[date].calmActivity).toBeUndefined();
  await act(async () => { await result.current.removeLifeStyleEntry(date, 'dimmedLights'); });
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
  const { result } = renderHook(useLifeStyleStorage);
  await waitFor(() => expect(result.current.lifeStyleLoading).toBe(false));
  const failingWrite = jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('Storage unavailable'));
  await act(async () => {
    await expect(result.current.logLifeStyleEntry(date, 'dimmedLights', true)).rejects.toThrow('Storage unavailable');
  });
  expect(result.current.lifeStyleLog).toEqual({});
  failingWrite.mockRestore();
  await act(async () => { await result.current.logLifeStyleEntry(date, 'dimmedLights', false); });
  expect(result.current.lifeStyleLog[date].dimmedLights?.value).toBe(false);
});
