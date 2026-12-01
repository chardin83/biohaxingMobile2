import * as Haptics from 'expo-haptics';
import { useCallback } from 'react';

import type { NutritionEntry } from '@/app/context/storage/nutrition/nutritionTypes';
import { useStorage } from '@/app/context/StorageContext';
import type { BarcodeProduct, BarcodeProductType } from '@/services/openFoodFacts';
import { toRecordedAt } from '@/utils/dateUtils';
import { hasCaffeine } from '@/utils/drinkCaffeine';
import { scaleBarcodeLabelNutrition, scaleNutritionComposition } from '@/utils/nutritionComposition';
import { scaleBarcodeMicronutrients } from '@/utils/openFoodFactsMicronutrients';

import { useCatalogTracking } from './useCatalogTracking';

interface UseSaveNutritionProductParams {
  selectedDate: string;
  onFoodSaved: (entry: NutritionEntry) => void;
  onEntryAdded?: (entry: NutritionEntry) => void;
}

export const useSaveNutritionProduct = ({ selectedDate, onFoodSaved, onEntryAdded }: UseSaveNutritionProductParams) => {
  const { addNutritionEntry, addDrinkEntry } = useStorage();
  const trackCatalogSignals = useCatalogTracking(selectedDate);

  return useCallback(
    (product: BarcodeProduct, amount: number, productType: BarcodeProductType, time = new Date()) => {
      const recordedAt = toRecordedAt(selectedDate, time);
      const factor = amount / 100;
      const nutrition = {
        ...scaleBarcodeMicronutrients(product.nutrition, factor),
        glycemicIndex: product.nutrition.glycemicIndex,
        glycemicIndexIsEstimate: product.nutrition.glycemicIndexIsEstimate,
        name: product.name,
        calories: (product.nutrition.caloriesPer100g ?? 0) * factor,
        protein: (product.nutrition.proteinPer100g ?? 0) * factor,
        carbohydrates: (product.nutrition.carbohydratesPer100g ?? 0) * factor,
        ...scaleBarcodeLabelNutrition(product.nutrition, factor),
        fat: (product.nutrition.fatPer100g ?? 0) * factor,
        fiber: (product.nutrition.fiberPer100g ?? 0) * factor,
        alcoholGrams: product.nutrition.alcoholGramsPer100g === undefined ? undefined : product.nutrition.alcoholGramsPer100g * factor,
        caffeineMg: product.nutrition.caffeineMgPer100g === undefined ? undefined : Math.round(product.nutrition.caffeineMgPer100g * factor),
        ...(product.composition && scaleNutritionComposition(product.composition, factor)),
        ...(product.nutrition.polyphenolsMgPer100g && {
          polyphenolByType: Object.fromEntries(
            Object.entries(product.nutrition.polyphenolsMgPer100g).map(([key, value]) => [key, Math.round(value * factor * 10) / 10])
          ),
        }),
      };

      if (productType === 'drink') {
        const nutritionEntry = addNutritionEntry(selectedDate, {
          type: 'drink',
          recordedAt,
          ...nutrition,
        });

        addDrinkEntry(selectedDate, {
          nutritionEntryId: nutritionEntry.id,
          type: product.drinkType ?? 'drink',
          alcoholPercent: product.alcoholPercent,
          caffeinated: hasCaffeine({ type: product.drinkType, caffeinated: product.caffeinated }),
          name: product.name,
          amountMl: amount,
          ...(product.milkAmountMl !== undefined && { milkAmountMl: product.milkAmountMl }),
          recordedAt,
          source: 'manual',
        });
        onEntryAdded?.(nutritionEntry);
      } else {
        const nutritionEntry = addNutritionEntry(selectedDate, {
          type: 'meal',
          ...(product.sourceMealIngredients && {
            ingredients: product.sourceMealIngredients.map(food => ({ ...food, amount: food.amount * factor })),
          }),
          ...(product.catalogFoodKey && {
            ingredients: [{ name: product.name, amount, unit: 'g', catalogFoodKey: product.catalogFoodKey }],
          }),
          recordedAt,
          ...nutrition,
        });
        trackCatalogSignals(nutritionEntry.id, product, amount);
        onFoodSaved(nutritionEntry);
        onEntryAdded?.(nutritionEntry);
      }

      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    },
    [addDrinkEntry, addNutritionEntry, onEntryAdded, onFoodSaved, selectedDate, trackCatalogSignals]
  );
};
