import type { NutritionData } from '@/app/context/storage/nutrition/nutritionTypes';
import { getDrinkNutritionData } from '@/locales/drinkCatalog';
import type { DetectedDrink } from '@/services/gptServices';
import { getGlycemicIndexSummary } from '@/utils/glycemicIndex';

const additiveFields = [
  'calories', 'protein', 'carbohydrates', 'fat', 'fiber',
  'sugarsGrams', 'addedSugarGrams', 'caffeineMg', 'alcoholGrams',
] as const;

function addAmounts<K extends string>(left?: Partial<Record<K, number>>, right?: Partial<Record<K, number>>) {
  if (!right) return left;
  const totals: Partial<Record<K, number>> = { ...left };
  for (const key of Object.keys(right) as K[]) {
    totals[key] = (totals[key] ?? 0) + (right[key] ?? 0);
  }
  return totals;
}

export function addCatalogDrinkNutrition(analysis: NutritionData, drinks: readonly DetectedDrink[]): NutritionData {
  if (!drinks.length) return analysis;
  const servings = drinks.map(drink => getDrinkNutritionData(drink.type, drink.name, drink.amountMl, drink.milkAmountMl));
  const totals = { ...analysis };

  for (const serving of servings) {
    for (const field of additiveFields) {
      const amount = serving[field];
      if (amount !== undefined) totals[field] = (totals[field] ?? 0) + amount;
    }
    totals.vitaminsByType = addAmounts(totals.vitaminsByType, serving.vitaminsByType);
    totals.mineralsByType = addAmounts(totals.mineralsByType, serving.mineralsByType);
    totals.polyphenolByType = addAmounts(totals.polyphenolByType, serving.polyphenolByType);
  }

  const gi = getGlycemicIndexSummary([analysis, ...servings]);
  totals.glycemicIndex = gi.glycemicIndex;
  totals.glycemicIndexCoverage = gi.coverage;
  totals.glycemicIndexIsEstimate = [analysis, ...servings].some(entry => entry.glycemicIndexIsEstimate) || undefined;
  return totals;
}
