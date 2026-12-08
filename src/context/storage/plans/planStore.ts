import { randomUUID } from 'expo-crypto';

import { SupplementPlan, SupplementPlanInput } from '@/src/domain/SupplementPlan';
import { SupplementPlanEntry } from '@/src/domain/SupplementPlanEntry';

import { emitArchivedPlans, emitPlans } from './planEvents';
import { getArchivedPlans, getPlans, saveArchivedPlans, savePlans } from './planStorage';
import {
  type ArchivedPlansByCategory,
  type ArchivedPlanTipEntry,
  type ArchivedSupplementPlanEntry,
  type PlansByCategory,
  TrainingPlanSettings,
} from './planTypes';

/**
 * Ersätter hela plans-objektet.
 */
export const setPlans = async (plans: PlansByCategory): Promise<PlansByCategory> => {
  await savePlans(plans);
  emitPlans(plans);

  return plans;
};
let pendingPlanUpdate: Promise<unknown> = Promise.resolve();

export const updatePlans = (updater: Partial<PlansByCategory> | ((current: PlansByCategory) => PlansByCategory)): Promise<PlansByCategory> => {
  const operation = pendingPlanUpdate.then(async () => {
    const current = await getPlans();

    const updated =
      typeof updater === 'function'
        ? updater(current)
        : {
            ...current,
            ...updater,
          };

    return setPlans(updated);
  });
  pendingPlanUpdate = operation.catch(() => undefined);
  return operation;
};

export const saveSupplementToPlan = async (selectedPlan: SupplementPlan | SupplementPlanInput, supplement: SupplementPlanEntry, isEditingSupplement: boolean): Promise<SupplementPlan> => {
  const plans = await getPlans();
  const supplementPlans = plans.supplements ?? [];

  const existingPlan = supplementPlans.find(plan => 'id' in selectedPlan && plan.id === selectedPlan.id);

  const targetKey = supplement.supplement?.id ?? supplement.supplement?.name;

  if (!targetKey) {
    throw new Error('Ogiltigt tillskott (saknar id/namn).');
  }

  let updatedSupplementPlans: SupplementPlan[];
  let updatedPlan: SupplementPlan;

  if (!existingPlan) {
    updatedPlan = {
      id: 'id' in selectedPlan ? selectedPlan.id : randomUUID(),
      name: selectedPlan.name,
      prefferedTime: selectedPlan.prefferedTime,
      supplements: [supplement],
      notify: selectedPlan.notify,
    };

    updatedSupplementPlans = [...supplementPlans, updatedPlan];
  } else if (isEditingSupplement) {
    updatedPlan = {
      ...existingPlan,
      supplements: (existingPlan.supplements ?? []).map(existingSupplement => {
        const existingKey = existingSupplement.supplement?.id ?? existingSupplement.supplement?.name;

        return existingKey === targetKey ? supplement : existingSupplement;
      }),
    };

    updatedSupplementPlans = supplementPlans.map(plan =>
      plan === existingPlan ? updatedPlan : plan
    );
  } else {
    const supplementExists = (existingPlan.supplements ?? []).some(existingSupplement => {
      const existingKey = existingSupplement.supplement?.id ?? existingSupplement.supplement?.name;

      return existingKey === targetKey;
    });

    if (supplementExists) {
      throw new Error(`Tillskottet "${supplement.supplement?.name ?? targetKey}" finns redan i planen.`);
    }

    updatedPlan = {
      ...existingPlan,
      supplements: [...(existingPlan.supplements ?? []), supplement],
    };

    updatedSupplementPlans = supplementPlans.map(plan =>
      plan === existingPlan ? updatedPlan : plan
    );
  }

  const nextPlans: PlansByCategory = {
    ...plans,
    supplements: updatedSupplementPlans,
  };

  await savePlans(nextPlans);
  emitPlans(nextPlans);

  return updatedPlan;
};

export const archivePlan = async (category: Exclude<keyof ArchivedPlansByCategory, 'supplements'>, planId: string) => {
  const [plans, archivedPlans] = await Promise.all([getPlans(), getArchivedPlans()]);

  const activePlans = plans[category];

  const index = activePlans.findIndex(plan => plan.id === planId);

  if (index < 0) {
    return;
  }

  const archivedPlan: ArchivedPlanTipEntry = {
    ...activePlans[index],
    endedAt: new Date().toISOString(),
  };

  const nextPlans: PlansByCategory = {
    ...plans,
    [category]: activePlans.filter((_, itemIndex) => itemIndex !== index),
  };

  const nextArchivedPlans: ArchivedPlansByCategory = {
    ...archivedPlans,
    [category]: [...archivedPlans[category], archivedPlan],
  };

  await Promise.all([savePlans(nextPlans), saveArchivedPlans(nextArchivedPlans)]);

  emitPlans(nextPlans);
  emitArchivedPlans(nextArchivedPlans);
};

export const archiveSupplement = async (supplementName: string, planId: string) => {
  const [plans, archivedPlans] = await Promise.all([getPlans(), getArchivedPlans()]);

  const planIndex = plans.supplements.findIndex(plan => plan.id === planId);

  if (planIndex < 0) {
    return;
  }

  const plan = plans.supplements[planIndex];

  const supplementIndex = plan.supplements.findIndex(item => item.supplement.name === supplementName);

  if (supplementIndex < 0) {
    return;
  }

  const archivedSupplement: ArchivedSupplementPlanEntry = {
    ...plan.supplements[supplementIndex],
    endedAt: new Date().toISOString(),
  };

  const remainingSupplements = plan.supplements.filter((_, index) => index !== supplementIndex);

  const nextSupplementPlans =
    remainingSupplements.length === 0
      ? plans.supplements.filter((_, index) => index !== planIndex)
      : plans.supplements.map((item, index) =>
          index === planIndex
            ? {
                ...item,
                supplements: remainingSupplements,
              }
            : item
        );

  const nextPlans: PlansByCategory = {
    ...plans,
    supplements: nextSupplementPlans,
  };

  const nextArchivedPlans: ArchivedPlansByCategory = {
    ...archivedPlans,
    supplements: [...archivedPlans.supplements, archivedSupplement],
  };

  await Promise.all([savePlans(nextPlans), saveArchivedPlans(nextArchivedPlans)]);

  emitPlans(nextPlans);
  emitArchivedPlans(nextArchivedPlans);
};

export const archiveSupplementPlan = async (planId: string) => {
  const [plans, archivedPlans] = await Promise.all([getPlans(), getArchivedPlans()]);

  const planIndex = plans.supplements.findIndex(plan => plan.id === planId);

  if (planIndex < 0) {
    return;
  }

  const plan = plans.supplements[planIndex];

  const endedAt = new Date().toISOString();

  const archivedSupplements: ArchivedSupplementPlanEntry[] = plan.supplements.map(supplement => ({
    ...supplement,
    endedAt,
  }));

  const nextPlans: PlansByCategory = {
    ...plans,
    supplements: plans.supplements.filter((_, index) => index !== planIndex),
  };

  const nextArchivedPlans: ArchivedPlansByCategory = {
    ...archivedPlans,
    supplements: [...archivedPlans.supplements, ...archivedSupplements],
  };

  await Promise.all([savePlans(nextPlans), saveArchivedPlans(nextArchivedPlans)]);

  emitPlans(nextPlans);
  emitArchivedPlans(nextArchivedPlans);
};

export const clearPlans = async () => {
  const empty: PlansByCategory = {
    supplements: [],
    training: [],
    nutrition: [],
    other: [],
    reasonSummary: {
      text: '',
      createdAt: '',
    },
  };

  await savePlans(empty);
  emitPlans(empty);
};

/**
 * Rensar arkiverade planer.
 */
export const clearArchivedPlans = async () => {
  const empty: ArchivedPlansByCategory = {
    training: [],
    nutrition: [],
    other: [],
    supplements: [],
  };

  await saveArchivedPlans(empty);
  emitArchivedPlans(empty);
};

export type PlanStorage = {
  plans: PlansByCategory;
  archivedPlans: ArchivedPlansByCategory;
  trainingPlanSettings: Record<string, TrainingPlanSettings>;
};
