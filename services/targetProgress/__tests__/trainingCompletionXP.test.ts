import type { PlanTipEntry } from '@/src/context/storage/plans/planTypes';
import type { TrainingLogEntry } from '@/src/context/storage/training/trainingTypes';
import { getImportedTrainingCompletionKeys, getTrainingCompletionClaims, getTrainingGoalCompletions } from '@/services/targetProgress/trainingCompletionXP';

it('rewards two eligible runs in a week and includes imported training in the sync summary', () => {
  const plan: PlanTipEntry = {
    id: 'plan-zone2_slow_running',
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
  expect(getTrainingGoalCompletions(synced, [plan], '2020-01-09')).toEqual([
    { key, tipId: plan.tipId, date: '2020-01-09', imported: true },
  ]);
  expect(getTrainingGoalCompletions({ ...synced, '2020-01-09': [run('2020-01-09', 'manual')] }, [plan], '2020-01-09')).toEqual([
    { key, tipId: plan.tipId, date: '2020-01-09', imported: false },
  ]);
});

it('counts high-intensity minutes for the lactate goal without counting the full workout', () => {
  const date = '2020-01-09';
  const plan: PlanTipEntry = {
    id: 'plan-vigorous_exercise_lactate',
    tipId: 'vigorous_exercise_lactate', startedAt: date + 'T09:00:00', editedAt: date + 'T09:00:00',
    createdBy: 'user', editedBy: 'user', planCategory: 'training',
  };
  const run: TrainingLogEntry = {
    id: 'run', date, origin: 'healthkit', activityType: 'running', durationMinutes: 123.5666666666667,
    moderateMinutes: 123.5666666666667, intensityMinutes: 0, createdAt: date + 'T12:00:00',
  };
  expect(getTrainingCompletionClaims({ [date]: [run] }, [plan], date)).toEqual({});
  expect(getTrainingCompletionClaims({ [date]: [{ ...run, intensityMinutes: 20, highIntensityMinutes: 1.9 }] }, [plan], date)).toEqual({});
  expect(getTrainingCompletionClaims({ [date]: [{ ...run, intensityMinutes: 20, highIntensityMinutes: 2 }] }, [plan], date))
    .toHaveProperty(`training|vigorous_exercise_lactate|daily|${date}`);
});
