import AsyncStorage from '@react-native-async-storage/async-storage';

import { getArchivedPlans, getPlans } from '../planStorage';
import { archivePlan } from '../planStore';

const legacyTip = {
  tipId: 'daily_walk',
  startedAt: '2026-09-01',
  createdBy: 'user',
  editedAt: '2026-09-01',
  editedBy: 'user',
  planCategory: 'training',
};

beforeEach(async () => {
  await AsyncStorage.clear();
});

it('persists distinct IDs for legacy tips and preserves an existing ID', async () => {
  const existing = { ...legacyTip, id: 'existing' };
  await AsyncStorage.setItem('plans', JSON.stringify({ training: [legacyTip, legacyTip, existing] }));

  const [first, second] = await Promise.all([getPlans(), getPlans()]);
  expect(second.training).toEqual(first.training);
  expect(new Set(first.training.map(tip => tip.id)).size).toBe(3);
  expect(first.training[2]).toEqual(existing);
  expect(JSON.parse((await AsyncStorage.getItem('plans'))!).training).toEqual(first.training);
});

it('migrates archived tips and archives an active tip by its migrated ID', async () => {
  const archived = { ...legacyTip, endedAt: '2026-10-01' };
  await AsyncStorage.setItem('archivedPlans', JSON.stringify({ training: [archived] }));
  await AsyncStorage.setItem('plans', JSON.stringify({ training: [legacyTip, legacyTip] }));

  const [existingArchive] = (await getArchivedPlans()).training;
  expect(existingArchive).toEqual({ ...archived, id: expect.any(String) });
  expect(JSON.parse((await AsyncStorage.getItem('archivedPlans'))!).training).toEqual([existingArchive]);

  const [retained, toArchive] = (await getPlans()).training;
  await archivePlan('training', toArchive.id);
  expect((await getPlans()).training).toEqual([retained]);
  expect((await getArchivedPlans()).training).toEqual([
    existingArchive,
    { ...toArchive, endedAt: expect.any(String) },
  ]);
});
