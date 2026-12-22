import { getDrinkNutritionData } from '@/locales/drinkCatalog';
import type { DetectedDrink } from '@/services/gptServices';
import type { NutritionData } from '@/src/context/storage/nutrition/nutritionTypes';
import { mergeMicrobiomeSupportLists } from '@/types/microbiome';
import { getGlycemicIndexSummary } from '@/utils/glycemicIndex';

const additiveFields = [
  'calories', 'protein', 'carbohydrates', 'fat', 'fiber',
  'sugarsGrams', 'addedSugarGrams', 'saltGrams', 'caffeineMg', 'alcoholGrams', 'spermidineMg', 'ergothioneineMg',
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
  return addNutritionServings(analysis, drinks.map(drink => getDrinkNutritionData(drink.type, drink.name, drink.amountMl, drink.milkAmountMl)));
}

export function addNutritionServings(analysis: NutritionData, servings: readonly NutritionData[]): NutritionData {
  if (!servings.length) return analysis;
  const totals = { ...analysis };

  for (const serving of servings) {
    for (const field of additiveFields) {
      const amount = serving[field];
      if (amount !== undefined) totals[field] = (totals[field] ?? 0) + amount;
    }
    totals.fiberByType = addAmounts(totals.fiberByType, serving.fiberByType);
    totals.fiberSubtypeTotals = addAmounts(totals.fiberSubtypeTotals, serving.fiberSubtypeTotals);
    totals.aminoAcidsByType = addAmounts(totals.aminoAcidsByType, serving.aminoAcidsByType);
    totals.carotenoidsByType = addAmounts(totals.carotenoidsByType, serving.carotenoidsByType);
    totals.vitaminsByType = addAmounts(totals.vitaminsByType, serving.vitaminsByType);
    totals.vitaminLikeByType = addAmounts(totals.vitaminLikeByType, serving.vitaminLikeByType);
    totals.mineralsByType = addAmounts(totals.mineralsByType, serving.mineralsByType);
    totals.polyphenolByType = addAmounts(totals.polyphenolByType, serving.polyphenolByType);
  }

  if (servings.some(serving => serving.microbiomeSupport?.length)) {
    totals.microbiomeSupport = mergeMicrobiomeSupportLists([analysis, ...servings].flatMap(item => item.microbiomeSupport ?? []));
  }

  const gi = getGlycemicIndexSummary([analysis, ...servings]);
  totals.glycemicIndex = gi.glycemicIndex;
  totals.glycemicIndexCoverage = gi.coverage;
  totals.glycemicIndexIsEstimate = [analysis, ...servings].some(entry => entry.glycemicIndexIsEstimate) || undefined;
  return totals;
}
