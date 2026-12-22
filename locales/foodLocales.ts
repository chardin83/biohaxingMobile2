import en from './en/food.json';
import sv from './sv/food.json';

// Register each food translation once for display, catalog matching and AI labels.
export const foodLocales = { en, sv };

export type FoodLabel = {
  name: string;
  aliases?: readonly string[];
};
