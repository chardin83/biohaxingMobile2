import { extractTypedTotals } from '@/utils/analyzeNutrition';

it('preserves trace vitamin D amounts in mg and counts duplicate response fields once', () => {
  const vitamins = extractTypedTotals({
    nutritionDetails: { vitamins: { vitamin_d: 0.0001, vitamin_c: 0 } },
    vitaminsByType: { vitamin_d: 0.0001, vitamin_c: 5, vitamin_b12: 0.001 },
  }, null).vitaminsByType;

  expect(vitamins).toMatchObject({ vitamin_d: 0.0001, vitamin_c: 0, vitamin_b12: 0.001 });
});
