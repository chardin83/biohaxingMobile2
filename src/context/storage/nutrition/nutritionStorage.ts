import { roundToOneDecimal } from '@/utils/analyzeNutrition';
import { getWeightedGlycemicIndex } from '@/utils/glycemicIndex';

import { getStorageSize } from '../shared/storageSize';
import { getDailyRange, getTrackingKeys, removeDailyValue, saveDailyValue } from '../shared/trackingStorage';
import type {
  DailyNutritionSummary,
  DailyNutritionTracking,
  MealEntry,
  NutritionEntry,
  NutritionTrackingContribution,
  WeeklyNutritionTracking,
} from './nutritionTypes';

const DAILY_NUTRITION_NAMESPACE = 'dailyNutritionTracking';
const WEEKLY_NUTRITION_NAMESPACE = 'weeklyNutritionTracking';

export type NutritionStorage = {
  dailyNutritionTracking: DailyNutritionTracking;
  weeklyNutritionTracking: WeeklyNutritionTracking;
};

// Private

const buildDailyNutritionSummary = (sourceEntries: NutritionEntry[], dateKey: string): DailyNutritionSummary => {
  const entries = sourceEntries.map(entry =>
    entry.caffeineMg === undefined || Number.isInteger(entry.caffeineMg) ? entry : { ...entry, caffeineMg: Math.round(entry.caffeineMg) }
  );
  const rawTotals = entries.reduce(
    (acc, entry) => ({
      protein: acc.protein + (entry.protein ?? 0),
      calories: acc.calories + (entry.calories ?? 0),
      carbohydrates: acc.carbohydrates + (entry.carbohydrates ?? 0),
      fat: acc.fat + (entry.fat ?? 0),
      fiber: acc.fiber + (entry.fiber ?? 0),
      alcoholGrams: acc.alcoholGrams + (entry.alcoholGrams ?? 0),
      caffeineMg: acc.caffeineMg + (entry.caffeineMg ?? 0),
    }),
    {
      protein: 0,
      calories: 0,
      carbohydrates: 0,
      fat: 0,
      fiber: 0,
      caffeineMg: 0,
      alcoholGrams: 0,
    }
  );

  const totals = {
    glycemicIndex: getWeightedGlycemicIndex(entries),
    protein: roundToOneDecimal(rawTotals.protein),
    calories: roundToOneDecimal(rawTotals.calories),
    carbohydrates: roundToOneDecimal(rawTotals.carbohydrates),
    fat: roundToOneDecimal(rawTotals.fat),
    fiber: roundToOneDecimal(rawTotals.fiber),
    alcoholGrams: entries.some(entry => entry.alcoholGrams !== undefined) ? roundToOneDecimal(rawTotals.alcoholGrams) : undefined,
    caffeineMg: entries.some(entry => entry.caffeineMg !== undefined) ? Math.round(rawTotals.caffeineMg) : undefined,
  };

  return {
    date: dateKey,
    entries,
    totals,
    goalsMet: {
      protein: totals.protein >= 100,
      calories: totals.calories >= 2000,
      carbohydrates: totals.carbohydrates >= 250,
      fat: totals.fat >= 70,
      fiber: totals.fiber >= 25,
    },
  };
};

const saveDailyNutritionTracking = (dateKey: string, summary: DailyNutritionSummary): Promise<void> =>
  saveDailyValue(DAILY_NUTRITION_NAMESPACE, dateKey, summary);

const removeDailyNutritionTracking = (dateKey: string): Promise<void> => removeDailyValue(DAILY_NUTRITION_NAMESPACE, dateKey);

const getAllDailyNutritionTracking = async (): Promise<DailyNutritionTracking> => {
  const dateKeys = await getTrackingKeys(DAILY_NUTRITION_NAMESPACE);

  return getDailyRange<DailyNutritionSummary>(DAILY_NUTRITION_NAMESPACE, dateKeys);
};

// Public

export const syncDailyNutritionTracking = (previous: DailyNutritionTracking, updated: DailyNutritionTracking): void => {
  const dateKeys = new Set([...Object.keys(previous), ...Object.keys(updated)]);

  dateKeys.forEach(dateKey => {
    const previousSummary = previous[dateKey];
    const updatedSummary = updated[dateKey];

    if (previousSummary === updatedSummary) {
      return;
    }

    if (!updatedSummary) {
      removeDailyNutritionTracking(dateKey).catch(error => {
        console.error(`Failed to remove nutrition for ${dateKey}`, error);
      });
      return;
    }

    saveDailyNutritionTracking(dateKey, updatedSummary).catch(error => {
      console.error(`Failed to save nutrition for ${dateKey}`, error);
    });
  });
};

const RECENT_MEAL_LIMIT = 20;

export const getRecentMeals = (tracking: DailyNutritionTracking): MealEntry[] => {
  const meals: MealEntry[] = [];
  const dateKeys = Object.keys(tracking).sort((a, b) => b.localeCompare(a));

  for (const dateKey of dateKeys) {
    const entries = tracking[dateKey]?.entries ?? [];
    const dayMeals = entries
      .filter((entry): entry is MealEntry => entry.type === 'meal')
      .sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime());

    meals.push(...dayMeals);

    if (meals.length >= RECENT_MEAL_LIMIT) {
      return meals.slice(0, RECENT_MEAL_LIMIT);
    }
  }

  return meals;
};

export const getFavoriteMeals = (tracking: DailyNutritionTracking): MealEntry[] =>
  Object.values(tracking)
    .flatMap(day => day.entries.filter((entry): entry is MealEntry => entry.type === 'meal' && !!entry.favorite))
    .sort((a, b) => Date.parse(b.recordedAt) - Date.parse(a.recordedAt));

export const addNutritionEntryToTracking = (tracking: DailyNutritionTracking, dateKey: string, entry: NutritionEntry): DailyNutritionTracking => {
  const updated = {
    ...tracking,
    [dateKey]: buildDailyNutritionSummary([...(tracking[dateKey]?.entries ?? []), entry], dateKey),
  };
  if (entry.type !== 'meal') return updated;

  const recentIds = new Set(getRecentMeals(updated).map(meal => meal.id));
  for (const [key, summary] of Object.entries(updated)) {
    if (!summary.entries.some(item => item.type === 'meal' && item.ingredients && !item.favorite && !recentIds.has(item.id))) continue;
    const entries = summary.entries.map(item => {
      if (item.type !== 'meal' || !item.ingredients || item.favorite || recentIds.has(item.id)) return item;
      const meal = { ...item };
      delete meal.ingredients;
      return meal;
    });
    updated[key] = { ...summary, entries };
  }
  return updated;
};

export const updateNutritionEntryInTracking = (
  tracking: DailyNutritionTracking,
  dateKey: string,
  entryId: string,
  updates: Partial<NutritionEntry>
): DailyNutritionTracking => {
  const summary = tracking[dateKey];

  if (!summary) {
    return tracking;
  }

  const entries = summary.entries.map(entry => (entry.id === entryId ? { ...entry, ...updates } : entry));

  return {
    ...tracking,
    [dateKey]: buildDailyNutritionSummary(entries, dateKey),
  };
};

export const removeNutritionEntryFromTracking = (tracking: DailyNutritionTracking, dateKey: string, entryId: string): DailyNutritionTracking => {
  const summary = tracking[dateKey];

  if (!summary) {
    return tracking;
  }

  const entries = summary.entries.filter(entry => entry.id !== entryId);

  const updated = { ...tracking };

  if (entries.length === 0) {
    delete updated[dateKey];
  } else {
    updated[dateKey] = buildDailyNutritionSummary(entries, dateKey);
  }

  return updated;
};

export const getRecentDailyNutritionTracking = async (dayLimit: number): Promise<DailyNutritionTracking> => {
  const dateKeys = await getTrackingKeys(DAILY_NUTRITION_NAMESPACE);

  const recentDateKeys = dateKeys.slice(Math.max(0, dateKeys.length - dayLimit));

  return getDailyRange<DailyNutritionSummary>(DAILY_NUTRITION_NAMESPACE, recentDateKeys);
};

export const saveWeeklyNutritionTracking = (weekKey: string, contributions: NutritionTrackingContribution[]): Promise<void> =>
  saveDailyValue(WEEKLY_NUTRITION_NAMESPACE, weekKey, contributions);

export const removeWeeklyNutritionTracking = (weekKey: string): Promise<void> => removeDailyValue(WEEKLY_NUTRITION_NAMESPACE, weekKey);

export const getWeeklyNutritionTracking = async (): Promise<WeeklyNutritionTracking> => {
  const weekKeys = await getTrackingKeys(WEEKLY_NUTRITION_NAMESPACE);

  return getDailyRange<NutritionTrackingContribution[]>(WEEKLY_NUTRITION_NAMESPACE, weekKeys);
};

export const getNutritionStorage = async (): Promise<NutritionStorage> => {
  const [dailyNutritionTracking, weeklyNutritionTracking] = await Promise.all([getAllDailyNutritionTracking(), getWeeklyNutritionTracking()]);

  return {
    dailyNutritionTracking,
    weeklyNutritionTracking,
  };
};

export const getNutritionStorageSize = (): Promise<number> => getStorageSize([DAILY_NUTRITION_NAMESPACE, WEEKLY_NUTRITION_NAMESPACE]);
