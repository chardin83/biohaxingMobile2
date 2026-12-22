import { addNutritionEntryToTracking, getFavoriteMeals, getRecentMeals, updateNutritionEntryInTracking } from '@/src/context/storage/nutrition/nutritionStorage';
import type { DailyNutritionTracking, MealEntry } from '@/src/context/storage/nutrition/nutritionTypes';

it('keeps ingredients for the same 20 meals shown in the copy list', () => {
  let tracking: DailyNutritionTracking = {};
  for (let day = 1; day <= 21; day++) {
    const date = `2026-10-${String(day).padStart(2, '0')}`;
    const meal: MealEntry = {
      id: String(day), type: 'meal', name: 'Apple', recordedAt: `${date}T12:00:00.000Z`,
      calories: 52, protein: 0, carbohydrates: 14, fat: 0, fiber: 2,
      ingredients: [{ name: 'Apple', amount: 100, unit: 'g' }],
    };
    tracking = addNutritionEntryToTracking(tracking, date, meal);
  }
  const recentMeals = getRecentMeals(tracking);
  expect(recentMeals).toHaveLength(20);
  expect(recentMeals.every(meal => meal.ingredients?.[0].amount === 100)).toBe(true);
  expect(tracking['2026-10-01'].entries[0]).toMatchObject({ id: '1', calories: 52 });
  expect(tracking['2026-10-01'].entries[0]).not.toHaveProperty('ingredients');
});

it('keeps favorites and their ingredients beyond the recent list until unstarred', () => {
  const date = '2026-10-01';
  const meal: MealEntry = {
    id: 'breakfast', type: 'meal', name: 'Apple', recordedAt: date + 'T09:00:00.000Z',
    calories: 52, protein: 0, carbohydrates: 14, fat: 0, fiber: 2,
    ingredients: [{ name: 'Apple', amount: 100, unit: 'g' }],
  };
  let tracking = addNutritionEntryToTracking({}, date, meal);
  tracking = updateNutritionEntryInTracking(tracking, date, meal.id, { favorite: true });
  for (let i = 0; i < 21; i++) {
    tracking = addNutritionEntryToTracking(tracking, '2026-10-02', { ...meal, id: String(i), recordedAt: '2026-10-02T09:00:00.000Z' });
  }
  expect(getRecentMeals(tracking).some(entry => entry.id === meal.id)).toBe(false);
  expect(getFavoriteMeals(tracking)).toEqual([{ ...meal, favorite: true }]);
  tracking = updateNutritionEntryInTracking(tracking, date, meal.id, { favorite: false });
  expect(getFavoriteMeals(tracking)).toEqual([]);
  expect(tracking[date].entries[0]).toMatchObject(meal);
});
