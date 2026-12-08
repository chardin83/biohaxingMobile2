import type { PlanTipEntry } from '@/src/context/storage/plans/planTypes';
import { isImportedTraining } from '@/src/context/storage/training/trainingImport';
import type { DailyTrainingTracking } from '@/src/context/storage/training/trainingTypes';
import type { NutritionXpClaim } from '@/src/context/storage/xp/xpTyptes';
import { XP_FOR_NUTRITION_TIP_DAILY_COMPLETION, XP_FOR_NUTRITION_TIP_WEEKLY_COMPLETION } from '@/constants/XP';
import { tips } from '@/locales/tips';
import { toDateKey } from '@/utils/dateUtils';

import { getTargetDates } from './dateRange';
import { resolveTrainingTarget } from './trainingTargetProgress';

export function getTrainingCompletionClaims(
  tracking: DailyTrainingTracking,
  plans: readonly PlanTipEntry[],
  today = toDateKey(new Date())
): Record<string, NutritionXpClaim> {
  const claims: Record<string, NutritionXpClaim> = {};
  for (const plan of plans) {
    const tip = tips.find(candidate => candidate.id === plan.tipId);
    const period = tip?.targetPeriod;
    const targets = tip?.activityTargets;
    if (!period || !targets?.length || !Number.isFinite(Date.parse(plan.startedAt))) continue;

    const start = toDateKey(new Date(plan.startedAt));
    const eligibleTracking = Object.fromEntries(Object.entries(tracking).filter(([date]) => date >= start && date <= today));
    const periods = new Set(Object.keys(eligibleTracking).map(date => getTargetDates(date, period)[0]));

    for (const periodKey of periods) {
      const fulfilled = targets.every(target => resolveTrainingTarget({
        target: { ...target, source: 'training', period },
        selectedDate: periodKey,
        dailyTrainingTracking: eligibleTracking,
      }) >= target.amount);
      if (!fulfilled) continue;

      claims[`training|${plan.tipId}|${period}|${periodKey}`] = {
        tipId: plan.tipId,
        period,
        periodKey,
        awardedAt: new Date().toISOString(),
        xp: period === 'daily' ? XP_FOR_NUTRITION_TIP_DAILY_COMPLETION : XP_FOR_NUTRITION_TIP_WEEKLY_COMPLETION,
        inputSignature: '',
        targets: [],
      };
    }
  }
  return claims;
}

export type TrainingGoalCompletion = { key: string; tipId: string; date: string; imported: boolean };

export function getTrainingGoalCompletions(
  tracking: DailyTrainingTracking,
  plans: readonly PlanTipEntry[],
  today = toDateKey(new Date())
): TrainingGoalCompletion[] {
  const completions = getTrainingCompletionClaims(tracking, plans, today);
  return Object.entries(completions).flatMap(([key, claim]) => {
    const tip = tips.find(candidate => candidate.id === claim.tipId);
    const start = plans.find(plan => plan.tipId === claim.tipId)?.startedAt;
    if (!start || !tip?.activityTargets) return [];
    const startDate = toDateKey(new Date(start));
    const targets = tip.activityTargets;
    const dates = getTargetDates(claim.periodKey, claim.period).filter(date => date >= startDate && date <= today);
    const imported = dates.some(date =>
      tracking[date]?.some(entry => isImportedTraining(entry) && targets.some(target => target.activityTypes.includes(entry.activityType)))
    );
    const date = claim.period === 'daily' ? claim.periodKey : dates.find(candidate => {
      const trackingThroughDate = Object.fromEntries(dates.filter(day => day <= candidate).map(day => [day, tracking[day] ?? []]));
      return targets.every(target => resolveTrainingTarget({
        target: { ...target, source: 'training', period: claim.period },
        selectedDate: claim.periodKey,
        dailyTrainingTracking: trackingThroughDate,
      }) >= target.amount);
    });
    return date ? [{ key, tipId: claim.tipId, date, imported }] : [];
  });
}

export function getImportedTrainingCompletionKeys(tracking: DailyTrainingTracking, plans: readonly PlanTipEntry[]): string[] {
  return getTrainingGoalCompletions(tracking, plans).filter(goal => goal.imported).map(goal => goal.key);
}
