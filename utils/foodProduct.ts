import type { ImageSourcePropType } from 'react-native';

import type { MealEntry } from '@/app/context/storage/nutrition/nutritionTypes';
import englishFood from '@/locales/en/food.json';
import swedishFood from '@/locales/sv/food.json';
import type { BarcodeProduct } from '@/services/openFoodFacts';
import { FOOD_IMAGES, FOOD_NUTRIENT_PROFILES, type FoodNutrientProfile } from '@/types/nutrition/foodProfiles';

export type FoodKey = keyof typeof FOOD_NUTRIENT_PROFILES;

export const FOOD_KEYS = Object.keys(FOOD_NUTRIENT_PROFILES) as FoodKey[];

const normalizeFoodName = (name: string) => name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export function getBarcodeFoodImage(product: BarcodeProduct): ImageSourcePropType | undefined {
  const name = normalizeFoodName(product.name);
  const brand = normalizeFoodName(product.brand?.split(',')[0] ?? '');
  const foodName = brand && name.startsWith(brand + ' ') ? name.slice(brand.length + 1) : name;

  const compactName = foodName.replaceAll(' ', '');
  const matches = FOOD_KEYS.filter(key => FOOD_IMAGES[key] && [englishFood.foods, swedishFood.foods].some(foods => {
    const label = (foods as Record<string, { name: string }>)[key]?.name;
    if (!label) return false;
    const qualifierStart = label.lastIndexOf('(');
    const hasTrailingQualifier = qualifierStart >= 0 && label.endsWith(')') && label.indexOf(')', qualifierStart) === label.length - 1;
    const baseLabel = hasTrailingQualifier ? label.slice(0, qualifierStart) : label;
    return [baseLabel, baseLabel.split(',')[0]].some(candidate =>
      normalizeFoodName(candidate).replaceAll(' ', '') === compactName
    );
  }));
  if (matches.length === 1) return FOOD_IMAGES[matches[0]];

  return undefined;
}

export const getFoodProduct = (key: FoodKey, name: string): BarcodeProduct => {
  const { defaultServings, vegetableColor, plantName, catalogTrackingCounts, preparation: _preparation, ...composition } = FOOD_NUTRIENT_PROFILES[key] as FoodNutrientProfile;
  delete composition.sulfurRichVegetable;

  return {
    barcode: '',
    vegetableColor,
    plantName,
    catalogTrackingCounts,
    name,
    quantityValue: defaultServings[1]?.grams ?? defaultServings[0]?.grams ?? 100,
    quantityUnit: 'g',
    productType: 'food',
    fromCatalog: true,
    image: FOOD_IMAGES[key],
    composition,
    servings: defaultServings,
    nutrition: {},
  };
};

// A logged meal is treated as 100 % of its own nutrition so the amount can be scaled in percent.
export const getMealProduct = (meal: MealEntry): BarcodeProduct => {
  const composition: Record<string, unknown> = { ...meal };
  delete composition.id;
  delete composition.recordedAt;
  delete composition.type;
  delete composition.name;

  return {
    barcode: '',
    name: meal.name,
    quantityValue: 100,
    quantityUnit: '%',
    productType: 'food',
    fromCatalog: true,
    sourceMealId: meal.id,
    composition: composition as NonNullable<BarcodeProduct['composition']>,
    nutrition: {},
  };
};
