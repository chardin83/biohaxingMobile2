import type { Supplement } from '@/src/domain/Supplement';
import type { SupplementPlanEntry } from '@/src/domain/SupplementPlanEntry';

import type { PlansByCategory } from './planTypes';

export const pruneCustomSupplementReferences = (plans: PlansByCategory, customSupplements: Supplement[]): PlansByCategory => {
  const customSupplementIds = new Set(customSupplements.map(item => item.id));

  return {
    ...plans,
    supplements: plans.supplements.map(plan => ({
      ...plan,
      supplements: plan.supplements.filter((entry: SupplementPlanEntry) => {
        const isCustomSupplement = customSupplementIds.has(entry.supplement.id) || Boolean(entry.supplement.components);

        return !isCustomSupplement;
      }),
    })),
  };
};
