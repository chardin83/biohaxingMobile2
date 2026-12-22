import type { DetectedDrink } from '@/services/gptServices';
import type { NutritionData } from '@/src/context/storage/nutrition/nutritionTypes';
import type { WeeklyTrackingSignals } from '@/utils/analyzeNutrition';

import type { BarcodeAnalysisContext } from './barcodeAnalysis';
import type { CookingMethod } from './foodCatalogTypes';
import type { FoodKey } from './foodProfiles';

export type SelectedImageFile = {
  uri: string;
  name: string;
  type: string;
};

export type ReviewDrink = DetectedDrink & {
  confirmed: boolean;
  catalogMatched?: boolean;
};

export type PendingAnalysisReview = {
  favorite?: boolean;
  updateMealId?: string;
  barcodeContext?: BarcodeAnalysisContext;
  catalogDrinkOnly?: boolean;
  analyzedFoods?: IdentifiedFood[];
  analysis: NutritionData | null;
  weeklyTrackingSignals: WeeklyTrackingSignals;
  detectedDrinks?: ReviewDrink[];
  evidence: {
    sources: string[];
    inferred: string[];
    confidence: 'high' | 'medium' | 'low' | 'unknown';
  } | null;
  aiDescription: string | null;
  evidenceMessage: string | null;
  statusMessage: string | null;
};

export type IdentifiedFood = {
  name: string;
  preparation?: string | null;
  catalogFoodKey?: FoodKey;
  cookingMethod?: CookingMethod | null;
  cooledAfterCooking?: boolean | null;
  amount: number;
  unit: 'g' | 'ml';
  identificationConfidence?: 'high' | 'medium' | 'low';
  identificationReviewed?: boolean;
  source?: 'image' | 'user';
};
