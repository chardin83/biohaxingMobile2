import { tracksGrams } from '@/constants/nutritionPortions';
import { tips } from '@/locales/tips';
import type { MealEntry, NutritionTrackingContribution } from '@/src/context/storage/nutrition/nutritionTypes';
import { FOOD_NUTRIENT_PROFILES } from '@/types/nutrition/foodProfiles';

export function getMealGoalUpdates(
  tipId: string,
  entries: readonly MealEntry[],
  contributions: readonly NutritionTrackingContribution[]
) {
  const targets = (tips.find(tip => tip.id === tipId)?.trackingTargets ?? []).filter(target => target.aiInstruction?.trim());
  if (!targets.length) return [];

  return entries.flatMap(meal => {
    const signals = contributions.find(contribution => contribution.nutritionEntryId === meal.id)?.signals ?? {};
    const ingredients = meal.ingredients ?? [];
    const allCatalogFoods = ingredients.length > 0 && ingredients.every(food =>
      food.unit === 'g' && food.catalogFoodKey && Object.hasOwn(FOOD_NUTRIENT_PROFILES, food.catalogFoodKey)
    );
    const missingKeys: string[] = [];
    const catalogSignals: Record<string, number> = {};
    for (const target of targets) {
      const key = target.trackingKey;
      if (Object.hasOwn(signals, key)) continue;
      if (tracksGrams(target) && allCatalogFoods) {
        catalogSignals[key] = ingredients.reduce((grams, food) =>
          food.catalogFoodKey && FOOD_NUTRIENT_PROFILES[food.catalogFoodKey].catalogTrackingGrams?.includes(key)
            ? grams + food.amount
            : grams, 0);
      } else {
        missingKeys.push(key);
      }
    }
    return missingKeys.length || Object.keys(catalogSignals).length ? [{ meal, missingKeys, catalogSignals }] : [];
  });
}


export function getMealsMissingGoalData(...args: Parameters<typeof getMealGoalUpdates>) {
  return getMealGoalUpdates(...args)
    .filter(update => update.missingKeys.length > 0)
    .map(({ meal, missingKeys }) => ({ meal, missingKeys }));
}
