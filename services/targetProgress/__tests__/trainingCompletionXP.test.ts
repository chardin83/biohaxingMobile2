import type { PlanTipEntry } from '@/app/context/storage/plans/planTypes';
import type { TrainingLogEntry } from '@/app/context/storage/training/trainingTypes';
import { getImportedTrainingCompletionKeys, getTrainingCompletionClaims } from '@/services/targetProgress/trainingCompletionXP';

it('rewards two eligible runs in a week and includes imported training in the sync summary', () => {
  const plan: PlanTipEntry = {
    tipId: 'zone2_slow_running', startedAt: '2020-01-07T09:00:00', editedAt: '2020-01-07T09:00:00',
    createdBy: 'user', editedBy: 'user', planCategory: 'training',
  };
  const run = (date: string, origin: TrainingLogEntry['origin']): TrainingLogEntry => ({
    id: date, date, origin, activityType: 'running', durationMinutes: 30, createdAt: `${date}T12:00:00`,
  });
  const previous = {
    '2020-01-06': [run('2020-01-06', 'healthkit')],
    '2020-01-07': [run('2020-01-07', 'manual')],
  };
  expect(getTrainingCompletionClaims(previous, [plan], '2020-01-09')).toEqual({});
  const synced = { ...previous, '2020-01-09': [run('2020-01-09', 'healthkit')] };
  const key = 'training|zone2_slow_running|weekly|2020-01-06';
  expect(getTrainingCompletionClaims(synced, [plan], '2020-01-09')[key]?.xp).toBe(25);
  expect(getImportedTrainingCompletionKeys(synced, [plan])).toEqual([key]);
});
