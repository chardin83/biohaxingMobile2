import type { FoodColor } from './foodColor';
import type { NutritionComposition } from './nutritionProfile';

export type FoodServing = { grams: number; labelKey?: string };

export type FoodPreparation = 'raw' | 'boiled' | 'simmered' | 'roasted' | 'broiled' | 'fried' | 'cooked' | 'cooked_cooled' | 'dried' | 'canned' | 'fermented';

export type FoodNutrientProfile = NutritionComposition & {
  preparation?: FoodPreparation;
  sulfurRichVegetable?: boolean;
  vegetableColor?: FoodColor;
  /** Canonical plant identity, shared by preparations of the same plant. */
  plantName?: string;
  catalogTrackingCounts?: Record<string, number>;
  defaultServings: FoodServing[];
};
