import type { ImageSourcePropType } from 'react-native';

import { type FoodLabel, foodLocales } from '@/locales/foodLocales';
import type { BarcodeProduct } from '@/services/openFoodFacts';
import type { MealEntry } from '@/src/context/storage/nutrition/nutritionTypes';
import type { CookingMethod } from '@/types/nutrition/foodCatalogTypes';
import { FOOD_IMAGES, FOOD_NUTRIENT_PROFILES, type FoodNutrientProfile } from '@/types/nutrition/foodProfiles';

export type FoodKey = keyof typeof FOOD_NUTRIENT_PROFILES;

export const FOOD_KEYS = Object.keys(FOOD_NUTRIENT_PROFILES) as FoodKey[];

const normalizeFoodName = (name: string) =>
  name
    .normalize('NFC')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .trim();

const catalogIndexes = Object.values(foodLocales).map(locale => {
  const labels: Partial<Record<FoodKey, FoodLabel>> = locale.foods;
  const prefixes = locale.preparationNamePrefixes.map(value => normalizeFoodName(value) + ' ').sort((a, b) => b.length - a.length);
  const suffixes = locale.preparationNameSuffixes.map(value => ' ' + normalizeFoodName(value)).sort((a, b) => b.length - a.length);
  const identity = (name: string) => {
    const prefix = prefixes.find(candidate => name.startsWith(candidate));
    const base = prefix ? name.slice(prefix.length) : name;
    const suffix = suffixes.find(candidate => base.endsWith(candidate));
    return suffix ? base.slice(0, -suffix.length) : base;
  };

  const index = new Map<string, Set<FoodKey>>();
  for (const key of FOOD_KEYS) {
    const label = labels[key];
    if (!label || !FOOD_NUTRIENT_PROFILES[key].preparation) continue;
    for (const name of [label.name, ...(label.aliases ?? [])]) {
      const id = identity(normalizeFoodName(name));
      if (!id) continue;
      const matches = index.get(id) ?? new Set<FoodKey>();
      matches.add(key);
      index.set(id, matches);
    }
  }
  return { identity, index, labels };
});

export function findCatalogFoodCandidates(name: string): FoodKey[] {
  const normalized = normalizeFoodName(name);
  const matches = new Set<FoodKey>();
  for (const { identity, index } of catalogIndexes) {
    for (const key of index.get(identity(normalized)) ?? []) matches.add(key);
  }
  return [...matches];
}

export function findCatalogFoodKey(name: string, method: CookingMethod, cooled: boolean): FoodKey | undefined {
  const matches = findCatalogFoodCandidates(name);
  const cooledMatches = cooled ? matches.filter(key => FOOD_NUTRIENT_PROFILES[key].preparation === 'cooked_cooled') : [];
  const candidates = cooledMatches.length ? cooledMatches : matches.filter(key => FOOD_NUTRIENT_PROFILES[key].preparation === method);
  if (candidates.length) return candidates.length === 1 ? candidates[0] : undefined;
  const alternatives = matches.filter(key => FOOD_NUTRIENT_PROFILES[key].preparationAliases?.includes(method));
  return alternatives.length === 1 ? alternatives[0] : undefined;
}

export function getBarcodeFoodImage(product: BarcodeProduct): ImageSourcePropType | undefined {
  const name = normalizeFoodName(product.name);
  const brand = normalizeFoodName(product.brand?.split(',')[0] ?? '');
  const foodName = brand && name.startsWith(brand + ' ') ? name.slice(brand.length + 1) : name;

  const compactName = foodName.replaceAll(' ', '');
  const matches = FOOD_KEYS.filter(
    key =>
      FOOD_IMAGES[key] &&
      catalogIndexes.some(({ labels }) => {
        const label = labels[key]?.name;
        if (!label) return false;
        const qualifierStart = label.lastIndexOf('(');
        const hasTrailingQualifier = qualifierStart >= 0 && label.endsWith(')') && label.indexOf(')', qualifierStart) === label.length - 1;
        const baseLabel = hasTrailingQualifier ? label.slice(0, qualifierStart) : label;
        return [baseLabel, baseLabel.split(',')[0], ...(labels[key]?.aliases ?? [])].some(
          candidate => normalizeFoodName(candidate).replaceAll(' ', '') === compactName
        );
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
  delete composition.preparationAliases;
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
