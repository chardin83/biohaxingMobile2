import type { DailyHabitTracking } from '@/app/context/storage/habits/habitTypes';
import type { PlanTipEntry } from '@/app/context/storage/plans/planTypes';
import type { NutritionXpClaim } from '@/app/context/storage/xp/xpTyptes';
import { XP_FOR_NUTRITION_TIP_DAILY_COMPLETION, XP_FOR_NUTRITION_TIP_WEEKLY_COMPLETION } from '@/constants/XP';
import { tips } from '@/locales/tips';
import { toDateKey } from '@/utils/dateUtils';

import { getAutomaticHabitGoalKeys } from './automaticHabitSummary';
import { getTargetDates } from './dateRange';

export function getUnreadHabitCompletionXP(
  claims: Readonly<Record<string, NutritionXpClaim>>,
  tracking: DailyHabitTracking,
  seen: ReadonlySet<string>
): number {
  const unreadKeys = getAutomaticHabitGoalKeys(tracking);
  for (const key of seen) unreadKeys.delete(key);
  if (!unreadKeys.size) return 0;

  let total = 0;
  for (const [key, claim] of Object.entries(claims)) {
    if (!key.startsWith('habit|') || claim.period !== 'daily') continue;
    const tip = tips.find(candidate => candidate.id === claim.tipId);
    if (tip?.habitTargets?.some(target => unreadKeys.has(`${claim.periodKey}|${target.trackingKey}`))) total += claim.xp;
  }
  return total;
}

export function getHabitCompletionClaims(
  tracking: DailyHabitTracking,
  plans: readonly PlanTipEntry[],
  today = toDateKey(new Date())
): Record<string, NutritionXpClaim> {
  const claims: Record<string, NutritionXpClaim> = {};
  const loggedDates = Object.keys(tracking).filter(date => date <= today);
  for (const plan of plans) {
    const tip = tips.find(candidate => candidate.id === plan.tipId);
    const period = tip?.targetPeriod;
    const targets = tip?.habitTargets;
    if (!period || !targets?.length || !Number.isFinite(Date.parse(plan.startedAt))) continue;
    const start = toDateKey(new Date(plan.startedAt));
    const dates = loggedDates.filter(date => date >= start && targets.some(target => tracking[date]?.[target.trackingKey]));
    const periods = new Set(dates.map(date => getTargetDates(date, period)[0]));

    for (const periodKey of periods) {
      const periodDates = getTargetDates(periodKey, period).filter(date => date >= start && date <= today);
      const results = targets.map(target => {
        const actual = periodDates.reduce((sum, date) => sum + (tracking[date]?.[target.trackingKey]?.value ?? 0), 0);
        const saved = period === 'daily' ? tracking[periodKey]?.[target.trackingKey] : undefined;
        return {
          tag: target.trackingKey,
          amount: saved?.targetAmount ?? target.amount,
          unit: target.unit,
          period,
          actual,
          isMet: target.inputMode === 'automatic'
            ? saved?.sourceRevision !== undefined && saved.isFulfilled === true
            : (saved?.isFulfilled ?? actual >= target.amount),
          label: target.trackingKey,
        };
      });
      if (!results.every(result => result.isMet)) continue;

      const claimKey = `habit|${plan.tipId}|${period}|${periodKey}`;
      claims[claimKey] = {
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
