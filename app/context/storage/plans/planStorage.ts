import AsyncStorage from '@react-native-async-storage/async-storage';

import { getStorageSize } from '../shared/storageSize';
import { PlanStorage } from './planStore';
import { type ArchivedPlansByCategory, EMPTY_ARCHIVED_PLANS, EMPTY_PLANS, type PlansByCategory, type PlanDraftTip, type ReasonSummary, TrainingPlanSettings } from './planTypes';

const STORAGE_KEYS = {
  PLANS: 'plans',
  ARCHIVED_PLANS: 'archivedPlans',
  TRAINING_PLAN_SETTINGS: 'trainingPlanSettings',
} as const;

// Serialize storage operations so a migration cannot overwrite a newer save or clear.
let planStorageOperation: Promise<unknown> = Promise.resolve();

function runPlanStorageOperation<T>(operation: () => Promise<T>): Promise<T> {
  const result = planStorageOperation.then(operation);
  planStorageOperation = result.catch(() => undefined);
  return result;
}

function migrateTipIds<T extends PlanDraftTip>(
  items: T[],
  group: string,
  markChanged: () => void,
): (T & { id: string })[] {
  const usedIds = new Set(items.map(item => item.id));
  return items.map(item => {
    if (typeof item.id === 'string' && item.id.trim()) return { ...item, id: item.id };

    const prefix = `legacy:${JSON.stringify([group, item.tipId, item.startedAt])}`;
    let sequence = 1;
    let id = `${prefix}:${sequence}`;
    while (usedIds.has(id)) {
      sequence += 1;
      id = `${prefix}:${sequence}`;
    }
    usedIds.add(id);
    markChanged();
    return { ...item, id };
  });
}

async function persistTipIdMigration(key: string, plans: PlansByCategory | ArchivedPlansByCategory) {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(plans));
  } catch (error) {
    // Keep the data readable and retry the same IDs on the next read.
    console.warn('planStorage: failed to persist migrated tip IDs', error);
  }
}

const normalizeReasonSummary = (value: unknown): ReasonSummary => {
  if (!value) {
    return {
      text: '',
      createdAt: '',
    };
  }

  if (typeof value === 'string') {
    return {
      text: value,
      createdAt: new Date().toISOString(),
    };
  }

  if (typeof value === 'object') {
    const item = value as Partial<ReasonSummary>;

    return {
      text: typeof item.text === 'string' ? item.text : '',
      createdAt: typeof item.createdAt === 'string' ? item.createdAt : '',
    };
  }

  return {
    text: '',
    createdAt: '',
  };
};

const normalizePlans = (raw: string | null, markChanged: () => void): PlansByCategory => {
  if (!raw) {
    return EMPTY_PLANS;
  }

  try {
    const parsed = JSON.parse(raw);

    // Bakåtkompatibilitet:
    // tidigare kunde plans vara en array med supplement-planer.
    if (Array.isArray(parsed)) {
      return {
        ...EMPTY_PLANS,
        supplements: parsed,
      };
    }

    return {
      supplements: Array.isArray(parsed?.supplements) ? parsed.supplements : [],
      training: migrateTipIds<PlanDraftTip>(Array.isArray(parsed?.training) ? parsed.training : [], 'active:training', markChanged),
      nutrition: migrateTipIds<PlanDraftTip>(Array.isArray(parsed?.nutrition) ? parsed.nutrition : [], 'active:nutrition', markChanged),
      other: migrateTipIds<PlanDraftTip>(Array.isArray(parsed?.other) ? parsed.other : [], 'active:other', markChanged),
      reasonSummary: normalizeReasonSummary(parsed?.reasonSummary),
    };
  } catch (error) {
    console.warn('planStorage: failed to parse plans', error);

    return EMPTY_PLANS;
  }
};

const normalizeArchivedPlans = (raw: string | null, markChanged: () => void): ArchivedPlansByCategory => {
  if (!raw) {
    return EMPTY_ARCHIVED_PLANS;
  }

  try {
    const parsed = JSON.parse(raw);

    const storedSupplements = Array.isArray(parsed?.supplements) ? parsed.supplements : [];

    /*
     * Bakåtkompatibilitet.
     *
     * Tidigare kunde archived supplements ligga som:
     *
     * {
     *   supplements: [
     *     {
     *       endedAt: "...",
     *       supplements: [...]
     *     }
     *   ]
     * }
     *
     * Nu vill vi ha en platt lista.
     */
    const supplements = storedSupplements.flatMap((item: any) => {
      if (Array.isArray(item?.supplements)) {
        return item.supplements.map((supplement: any) => ({
          ...supplement,
          endedAt: supplement.endedAt ?? item.endedAt ?? new Date().toISOString(),
        }));
      }

      return item;
    });

    return {
      training: migrateTipIds<PlanDraftTip & { endedAt: string }>(Array.isArray(parsed?.training) ? parsed.training : [], 'archived:training', markChanged),
      nutrition: migrateTipIds<PlanDraftTip & { endedAt: string }>(Array.isArray(parsed?.nutrition) ? parsed.nutrition : [], 'archived:nutrition', markChanged),
      other: migrateTipIds<PlanDraftTip & { endedAt: string }>(Array.isArray(parsed?.other) ? parsed.other : [], 'archived:other', markChanged),
      supplements,
    };
  } catch (error) {
    console.warn('planStorage: failed to parse archived plans', error);

    return EMPTY_ARCHIVED_PLANS;
  }
};

export const getPlans = (): Promise<PlansByCategory> => runPlanStorageOperation(async () => {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.PLANS);

    let migrated = false;
    const plans = normalizePlans(raw, () => { migrated = true; });
    if (migrated) await persistTipIdMigration(STORAGE_KEYS.PLANS, plans);
    return plans;
  } catch (error) {
    console.warn('planStorage: failed to load plans', error);

    return EMPTY_PLANS;
  }
});

export const savePlans = (plans: PlansByCategory): Promise<void> => runPlanStorageOperation(async () => {
  try {
    const normalized: PlansByCategory = {
      ...EMPTY_PLANS,
      ...plans,
      supplements: plans.supplements ?? [],
      training: plans.training ?? [],
      nutrition: plans.nutrition ?? [],
      other: plans.other ?? [],
      reasonSummary: normalizeReasonSummary(plans.reasonSummary),
    };

    await AsyncStorage.setItem(STORAGE_KEYS.PLANS, JSON.stringify(normalized));
  } catch (error) {
    console.warn('planStorage: failed to save plans', error);

    throw error;
  }
});

export const getArchivedPlans = (): Promise<ArchivedPlansByCategory> => runPlanStorageOperation(async () => {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.ARCHIVED_PLANS);

    let migrated = false;
    const plans = normalizeArchivedPlans(raw, () => { migrated = true; });
    if (migrated) await persistTipIdMigration(STORAGE_KEYS.ARCHIVED_PLANS, plans);
    return plans;
  } catch (error) {
    console.warn('planStorage: failed to load archived plans', error);

    return EMPTY_ARCHIVED_PLANS;
  }
});

export const saveArchivedPlans = (plans: ArchivedPlansByCategory): Promise<void> => runPlanStorageOperation(async () => {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.ARCHIVED_PLANS, JSON.stringify(plans));
  } catch (error) {
    console.warn('planStorage: failed to save archived plans', error);

    throw error;
  }
});

export const getTrainingPlanSettings = async (): Promise<Record<string, TrainingPlanSettings>> => {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.TRAINING_PLAN_SETTINGS);

    return raw ? JSON.parse(raw) : {};
  } catch (error) {
    console.warn('planStorage: failed to load training plan settings', error);

    return {};
  }
};

export const saveTrainingPlanSettings = async (value: Record<string, TrainingPlanSettings>): Promise<void> => {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.TRAINING_PLAN_SETTINGS, JSON.stringify(value));
  } catch (error) {
    console.warn('planStorage: failed to save training plan settings', error);

    throw error;
  }
};

export const clearPlansStorage = (): Promise<void> => runPlanStorageOperation(async () => {
  try {
    await AsyncStorage.removeItem(STORAGE_KEYS.PLANS);
  } catch (error) {
    console.warn('planStorage: failed to clear plans', error);

    throw error;
  }
});

export const clearArchivedPlansStorage = (): Promise<void> => runPlanStorageOperation(async () => {
  try {
    await AsyncStorage.removeItem(STORAGE_KEYS.ARCHIVED_PLANS);
  } catch (error) {
    console.warn('planStorage: failed to clear archived plans', error);

    throw error;
  }
});

export const clearTrainingPlanSettingsStorage = async (): Promise<void> => {
  try {
    await AsyncStorage.removeItem(STORAGE_KEYS.TRAINING_PLAN_SETTINGS);
  } catch (error) {
    console.warn('planStorage: failed to clear training plan settings', error);

    throw error;
  }
};

export const getPlanStorage = async (): Promise<PlanStorage> => {
  const [plans, archivedPlans, trainingPlanSettings] = await Promise.all([getPlans(), getArchivedPlans(), getTrainingPlanSettings()]);

  return {
    plans,
    archivedPlans,
    trainingPlanSettings,
  };
};

export const getPlanStorageSize = (): Promise<number> => getStorageSize([STORAGE_KEYS.PLANS, STORAGE_KEYS.ARCHIVED_PLANS, STORAGE_KEYS.TRAINING_PLAN_SETTINGS]);
