import type { PlanTipEntry } from '@/app/context/storage/plans/planTypes';
import { getHabitCompletionClaims, getUnreadHabitCompletionXP } from '@/services/targetProgress/habitCompletionXP';

const plan = (tipId: string): PlanTipEntry => ({
  id: `plan-${tipId}`,
  tipId, startedAt: '2026-11-10T09:00:00', editedAt: '2026-11-10T09:00:00',
  createdBy: 'user', editedBy: 'user', planCategory: 'other',
});

it('rewards a synced sleep goal and a manually completed habit once per day', () => {
  const sleep = { value: 7.5, targetAmount: 7, isFulfilled: true, sourceRevision: 'sleep-record' };
  const tracking = {
    '2026-11-09': { sleep_duration: sleep },
    '2026-11-10': { sleep_duration: sleep, box_breathing: { value: 3, isFulfilled: true } },
    '2026-11-11': { sleep_duration: { value: 6, isFulfilled: false, sourceRevision: 'short-night' } },
  };
  const claims = getHabitCompletionClaims(tracking, [plan('sleep_duration_consistency'), plan('box_breathing')], '2026-11-11');

  expect(Object.keys(claims)).toEqual([
    'habit|sleep_duration_consistency|daily|2026-11-10',
    'habit|box_breathing|daily|2026-11-10',
  ]);
  expect(Object.values(claims).map(claim => claim.xp)).toEqual([10, 10]);
  expect(getUnreadHabitCompletionXP(claims, tracking, new Set())).toBe(10);
  expect(getUnreadHabitCompletionXP(claims, tracking, new Set(['2026-11-10|sleep_duration']))).toBe(0);
});
