import type { FoodColor } from './foodColor';
import type { NutritionComposition } from './nutritionProfile';

export type FoodServing = { grams: number; labelKey?: string };

export const COOKING_METHODS = ['raw', 'cooked', 'boiled', 'steamed', 'simmered', 'fried', 'roasted', 'broiled', 'dried', 'canned', 'fermented'] as const;
export type CookingMethod = (typeof COOKING_METHODS)[number];
export type FoodPreparation = CookingMethod | 'cooked_cooled';

export type FoodNutrientProfile = NutritionComposition & {
  preparation?: FoodPreparation;
  preparationAliases?: CookingMethod[];
  sulfurRichVegetable?: boolean;
  vegetableColor?: FoodColor;
  /** Canonical plant identity, shared by preparations of the same plant. */
  plantName?: string;
  catalogTrackingCounts?: Record<string, number>;
  catalogTrackingGrams?: readonly string[];
  defaultServings: FoodServing[];
};
