import type { BarcodeNutrition } from '@/services/openFoodFacts';
import type { NutritionComposition } from '@/types/nutrition/nutritionProfile';

const scaleRecord = <T extends string>(record: Partial<Record<T, number>> | undefined, factor: number) =>
  record && (Object.fromEntries(Object.entries(record).map(([key, value]) => [key, (value as number) * factor])) as Partial<Record<T, number>>);

// Scales a per-100g composition to the given amount (factor = amount / 100).
export const scaleNutritionComposition = (composition: NutritionComposition, factor: number): NutritionComposition => {
  const round1 = (value: number) => Math.round(value * 10) / 10;

  return {
    ...composition,
    calories: Math.round(composition.calories * factor),
    protein: round1(composition.protein * factor),
    carbohydrates: round1(composition.carbohydrates * factor),
    sugarsGrams: composition.sugarsGrams === undefined ? undefined : composition.sugarsGrams * factor,
    addedSugarGrams: composition.addedSugarGrams === undefined ? undefined : composition.addedSugarGrams * factor,
    saltGrams: composition.saltGrams === undefined ? undefined : composition.saltGrams * factor,
    fat: round1(composition.fat * factor),
    fiber: round1(composition.fiber * factor),
    alcoholGrams: composition.alcoholGrams === undefined ? undefined : composition.alcoholGrams * factor,
    caffeineMg: composition.caffeineMg === undefined ? undefined : Math.round(composition.caffeineMg * factor),
    spermidineMg: composition.spermidineMg === undefined ? undefined : composition.spermidineMg * factor,
    ergothioneineMg: composition.ergothioneineMg === undefined ? undefined : composition.ergothioneineMg * factor,
    fiberByType: scaleRecord(composition.fiberByType, factor),
    fiberSubtypeTotals: scaleRecord(composition.fiberSubtypeTotals, factor),
    polyphenolByType: scaleRecord(composition.polyphenolByType, factor),
    carotenoidsByType: scaleRecord(composition.carotenoidsByType, factor),
    vitaminsByType: scaleRecord(composition.vitaminsByType, factor),
    vitaminLikeByType: scaleRecord(composition.vitaminLikeByType, factor),
    aminoAcidsByType: scaleRecord(composition.aminoAcidsByType, factor),
    mineralsByType: scaleRecord(composition.mineralsByType, factor),
  };
};

export const scaleBarcodeLabelNutrition = ({ sugarsPer100g, addedSugarsPer100g, saltPer100g, saltIngredients }: BarcodeNutrition, factor: number) => ({
  ...(sugarsPer100g !== undefined && { sugarsGrams: sugarsPer100g * factor }),
  ...(addedSugarsPer100g !== undefined && { addedSugarGrams: addedSugarsPer100g * factor }),
  ...(saltPer100g !== undefined && { saltGrams: saltPer100g * factor }),
  ...(saltIngredients && { saltIngredients }),
});
