import type { PlanTipEntry } from '@/app/context/storage/plans/planTypes';
import { isImportedTraining } from '@/app/context/storage/training/trainingImport';
import type { DailyTrainingTracking } from '@/app/context/storage/training/trainingTypes';
import type { NutritionXpClaim } from '@/app/context/storage/xp/xpTyptes';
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

export function getImportedTrainingCompletionKeys(tracking: DailyTrainingTracking, plans: readonly PlanTipEntry[]): string[] {
  const completions = getTrainingCompletionClaims(tracking, plans);
  return Object.entries(completions).filter(([, claim]) => {
    const tip = tips.find(candidate => candidate.id === claim.tipId);
    const start = plans.find(plan => plan.tipId === claim.tipId)?.startedAt;
    if (!start) return false;
    const startDate = toDateKey(new Date(start));
    return getTargetDates(claim.periodKey, claim.period).some(date =>
      date >= startDate && tracking[date]?.some(entry =>
        isImportedTraining(entry) && tip?.activityTargets?.some(target => target.activityTypes.includes(entry.activityType))
      )
    );
  }).map(([key]) => key);
}
