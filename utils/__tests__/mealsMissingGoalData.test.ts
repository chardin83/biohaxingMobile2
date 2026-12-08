import type { MealEntry } from '@/src/context/storage/nutrition/nutritionTypes';
import { getMealGoalUpdates, getMealsMissingGoalData } from '@/utils/mealsMissingGoalData';

it('finds only meals that need AI for the newly added goal', () => {
  const base = { type: 'meal', recordedAt: '2026-11-12T12:00:00Z', calories: 50, protein: 0, carbohydrates: 13, fat: 0, fiber: 2 } as const;
  const pear: MealEntry = { ...base, id: 'pear', name: 'Päron', ingredients: [{ name: 'Päron', amount: 100, unit: 'g' }] };
  const apple: MealEntry = { ...base, id: 'apple', name: 'Äpple', ingredients: [{ name: 'Äpple', amount: 100, unit: 'g', catalogFoodKey: 'apples' }] };
  expect(getMealGoalUpdates('pectin_fruit_berries', [apple], [])).toEqual([
    { meal: apple, missingKeys: [], catalogSignals: { pectin_rich_fruit_grams: 100 } },
  ]);
  const reviewed: MealEntry = { ...pear, id: 'reviewed' };
  expect(getMealsMissingGoalData('pectin_fruit_berries', [pear, apple, reviewed], [
    { nutritionEntryId: 'reviewed', date: '2026-11-12', signals: { pectin_rich_fruit_grams: 0 } },
  ])).toEqual([{ meal: pear, missingKeys: ['pectin_rich_fruit_grams'] }]);
});
