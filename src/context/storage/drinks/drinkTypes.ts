import type { DrinkType } from '@/services/gptServices';

import type { DailyTracking } from '../types/trackingTypes';

export type DrinkEntry = {
  id: string;
  nutritionEntryId?: string;
  type: DrinkType;
  name: string;
  amountMl?: number;
  milkAmountMl?: number;
  sugarFree?: boolean;
  caffeinated?: boolean;
  alcoholPercent?: number;
  recordedAt: string;
  source: 'meal_analysis' | 'manual';
};

export type DrinkEntryInput = Omit<DrinkEntry, 'id'>;

export type DailyDrinkTracking = DailyTracking<DrinkEntry[]>;
