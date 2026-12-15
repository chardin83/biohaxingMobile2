import type { ImageSourcePropType } from 'react-native';

import englishFood from '@/locales/en/food.json';
import swedishFood from '@/locales/sv/food.json';
import type { BarcodeProduct } from '@/services/openFoodFacts';
import type { MealEntry } from '@/src/context/storage/nutrition/nutritionTypes';
import type { CookingMethod } from '@/types/nutrition/foodCatalogTypes';
import { FOOD_IMAGES, FOOD_NUTRIENT_PROFILES, type FoodNutrientProfile } from '@/types/nutrition/foodProfiles';

export type FoodKey = keyof typeof FOOD_NUTRIENT_PROFILES;

export const FOOD_KEYS = Object.keys(FOOD_NUTRIENT_PROFILES) as FoodKey[];

const normalizeFoodName = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

const foodLocales = [englishFood, swedishFood];
const preparationPrefixes = foodLocales
  .flatMap(locale => locale.preparationNamePrefixes)
  .sort((a, b) => b.length - a.length)
  .map(prefix => prefix + ' ');
const preparationSuffixes = foodLocales.flatMap(locale => locale.preparationNameSuffixes.map(suffix => ' ' + suffix));

const catalogIdentity = (name: string) => {
  const normalized = normalizeFoodName(name);
  const prefix = preparationPrefixes.find(candidate => normalized.startsWith(candidate));
  const base = prefix ? normalized.slice(prefix.length) : normalized;
  const suffix = preparationSuffixes.find(candidate => base.endsWith(candidate));
  return suffix ? base.slice(0, -suffix.length) : base;
};

export function findCatalogFoodCandidates(name: string): FoodKey[] {
  const identity = catalogIdentity(name);
  if (!identity) return [];
  if (identity === 'blåbär' || identity === 'svenska blåbär' || identity === 'bilberry') return ['bilberries'];

  return FOOD_KEYS.filter(
    key =>
      FOOD_NUTRIENT_PROFILES[key].preparation &&
      foodLocales.some(({ foods }) => {
        const label = (foods as Partial<Record<FoodKey, { name: string }>>)[key]?.name;
        return label && catalogIdentity(label) === identity;
      })
  );
}

export function findCatalogFoodKey(name: string, method: CookingMethod, cooled: boolean): FoodKey | undefined {
  const matches = findCatalogFoodCandidates(name);
  const cooledMatches = cooled ? matches.filter(key => FOOD_NUTRIENT_PROFILES[key].preparation === 'cooked_cooled') : [];
  const candidates = cooledMatches.length ? cooledMatches : matches.filter(key => FOOD_NUTRIENT_PROFILES[key].preparation === method);
  return candidates.length === 1 ? candidates[0] : undefined;
}

export function getBarcodeFoodImage(product: BarcodeProduct): ImageSourcePropType | undefined {
  const name = normalizeFoodName(product.name);
  const brand = normalizeFoodName(product.brand?.split(',')[0] ?? '');
  const foodName = brand && name.startsWith(brand + ' ') ? name.slice(brand.length + 1) : name;

  const compactName = foodName.replaceAll(' ', '');
  const matches = FOOD_KEYS.filter(
    key =>
      FOOD_IMAGES[key] &&
      foodLocales.some(({ foods }) => {
        const label = (foods as Record<string, { name: string }>)[key]?.name;
        if (!label) return false;
        const qualifierStart = label.lastIndexOf('(');
        const hasTrailingQualifier = qualifierStart >= 0 && label.endsWith(')') && label.indexOf(')', qualifierStart) === label.length - 1;
        const baseLabel = hasTrailingQualifier ? label.slice(0, qualifierStart) : label;
        return [baseLabel, baseLabel.split(',')[0]].some(candidate => normalizeFoodName(candidate).replaceAll(' ', '') === compactName);
      })
  );
  if (matches.length === 1) return FOOD_IMAGES[matches[0]];

  return undefined;
}

export const getFoodProduct = (key: FoodKey, name: string): BarcodeProduct => {
  const {
    defaultServings,
    vegetableColor,
    plantName,
    catalogTrackingCounts,
    catalogTrackingGrams,
    ...composition
  } = FOOD_NUTRIENT_PROFILES[key] as FoodNutrientProfile;
  delete composition.preparation;
  delete composition.sulfurRichVegetable;

  return {
    barcode: '',
    vegetableColor,
    plantName,
    catalogTrackingCounts,
    catalogTrackingGrams,
    catalogFoodKey: key,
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
  delete composition.ingredients;

  return {
    barcode: '',
    name: meal.name,
    quantityValue: 100,
    quantityUnit: '%',
    productType: 'food',
    fromCatalog: true,
    sourceMealId: meal.id,
    sourceMealIngredients: meal.ingredients,
    composition: composition as NonNullable<BarcodeProduct['composition']>,
    nutrition: {},
  };
};
