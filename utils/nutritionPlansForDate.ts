import type { ArchivedPlanTipEntry, PlanTipEntry } from '@/src/context/storage/plans/planTypes';
import { toDateKey } from '@/utils/dateUtils';

export function getNutritionPlansForDate(
  dateKey: string,
  active: readonly PlanTipEntry[] = [],
  archived: readonly ArchivedPlanTipEntry[] = []
): (PlanTipEntry | ArchivedPlanTipEntry)[] {
  const plans = new Map<string, PlanTipEntry | ArchivedPlanTipEntry>();
  const entries: readonly (PlanTipEntry | ArchivedPlanTipEntry)[] = [...archived, ...active];
  for (const plan of entries) {
    if (plan.startedAt && dateKey < toDateKey(new Date(plan.startedAt))) continue;
    if ('endedAt' in plan && dateKey > toDateKey(new Date(plan.endedAt))) continue;
    plans.set(plan.tipId, plan);
  }
  return [...plans.values()];
}
