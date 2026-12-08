import AsyncStorage from '@react-native-async-storage/async-storage';

import { loadSeenProgress, saveSeenProgress } from '@/src/context/storage/app/seenProgressStorage';

import { resetSeenProgress } from '../resetSeenProgress';

it('makes both categories unseen once per token and keeps tracking data', async () => {
  await AsyncStorage.clear();
  const saved = { habits: new Set(['habit']), training: new Set(['training']) };
  await loadSeenProgress(saved);
  await AsyncStorage.setItem('dailyHabitTracking:2026-12-07', 'saved tracking');

  await resetSeenProgress('test-reset');
  expect(await loadSeenProgress(saved)).toEqual({ habits: new Set(), training: new Set() });
  expect(await AsyncStorage.getItem('dailyHabitTracking:2026-12-07')).toBe('saved tracking');

  await saveSeenProgress('habits', saved.habits);
  await resetSeenProgress('test-reset');
  expect(await loadSeenProgress(saved)).toEqual({ habits: saved.habits, training: new Set() });

  await resetSeenProgress('next-reset');
  expect(await loadSeenProgress(saved)).toEqual({ habits: new Set(), training: new Set() });
});

it('makes progress unseen on every launch in always mode', async () => {
  await AsyncStorage.clear();
  const saved = { habits: new Set(['habit']), training: new Set(['training']) };
  await loadSeenProgress(saved);
  await resetSeenProgress('always');
  await saveSeenProgress('training', saved.training);
  await resetSeenProgress('always');
  expect(await loadSeenProgress(saved)).toEqual({ habits: new Set(), training: new Set() });
});
