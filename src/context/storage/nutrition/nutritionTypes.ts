import { MineralType } from '@/constants/minerals';
import type { VitaminType } from '@/constants/vitamins';
import type { AiEstimatedNutrient } from '@/types/nutrition/nutrientProvenance';
import type { IdentifiedFood } from '@/types/nutrition/nutritionAnalysis';
import { NutritionComposition } from '@/types/nutrition/nutritionProfile';
import { NutritionTargetPeriod, NutritionTargetUnit } from '@/types/nutrition/nutritionTargets';

import { DailyTracking, WeeklyTracking } from '../types/trackingTypes';

export type TipTargetItem = {
  tag: string;
  unit: NutritionTargetUnit;
  period: NutritionTargetPeriod;
  amount: number;
  actual: number;
  foodActual?: number;
  supplementActual?: number;
  isMet: boolean;
  label: string;
  trackedItems?: WeeklyTrackingItem[];
  supplementIds?: string[];
};

export type TipTargetProgress = Pick<
  TipTargetItem,
  'tag' | 'unit' | 'period' | 'actual' | 'foodActual' | 'supplementActual' | 'isMet' | 'trackedItems' | 'supplementIds'
> & { amount?: number };

export type TipTargetUnit = NutritionTargetUnit;
export type TipTargetPeriod = NutritionTargetPeriod;

export type TipProgressItem = {
  tipId: string;
  title: string;
  areaId?: string;
  dateKey?: string;
  startedAt?: string;
  period: TipTargetPeriod;
  targets: Array<{
    tag: string;
    unit: TipTargetUnit;
    period: TipTargetPeriod;
    amount: number;
    actual: number;
    foodActual?: number;
    supplementActual?: number;
    isMet: boolean;
    label: string;
    trackedItems?: WeeklyTrackingItem[];
    supplementIds?: string[];
  }>;
  metCount: number;
  totalCount: number;
  isFulfilled: boolean;
  progress: number;
};

export type DailyNutritionTracking = DailyTracking<DailyNutritionSummary>;

export type WeeklyTrackingItem = { en: string; local: string };

export type WeeklyNutritionValue = WeeklyTrackingItem[] | number;

export type NutritionTrackingContribution = {
  nutritionEntryId: string;
  date: string;
  signals: Record<string, WeeklyNutritionValue>;
};

export type WeeklyNutritionTracking = WeeklyTracking<NutritionTrackingContribution[]>;

export type NutritionEntryType = 'meal' | 'food' | 'drink';

export type NutritionData = NutritionComposition & {
  analysisTier?: 'free' | 'premium' | 'trial';
  analysisCompleted?: boolean;
  aiEstimatedNutrients?: AiEstimatedNutrient[];
  aiEstimatedVitamins?: VitaminType[];
  aiEstimatedMinerals?: MineralType[];
  name: string;
  mineralsConfidenceByType?: Partial<Record<MineralType, 'high' | 'medium' | 'low' | 'unknown'>>;
};

export type NutritionEntryBase = NutritionData & {
  id: string;
  recordedAt: string;
};

export type MealEntry = NutritionEntryBase & {
  favorite?: boolean;
  ingredients?: IdentifiedFood[];
  type: Extract<NutritionEntryType, 'meal'>;
};

export type FoodEntry = NutritionEntryBase & {
  type: Extract<NutritionEntryType, 'food'>;
};

export type DrinkNutritionEntry = NutritionEntryBase & {
  type: Extract<NutritionEntryType, 'drink'>;
};

export type NutritionEntry = MealEntry | FoodEntry | DrinkNutritionEntry;

export type NutritionEntryInput = Omit<MealEntry, 'id'> | Omit<FoodEntry, 'id'> | Omit<DrinkNutritionEntry, 'id'>;

export type DailyNutritionSummary = {
  date: string;
  entries: NutritionEntry[];
  totals: {
    glycemicIndex?: number;
    caffeineMg?: number;
    alcoholGrams?: number;
    protein: number;
    calories: number;
    carbohydrates: number;
    fat: number;
    fiber: number;
  };
  goalsMet: {
    protein: boolean;
    calories: boolean;
    carbohydrates: boolean;
    fat: boolean;
    fiber: boolean;
  };
};
