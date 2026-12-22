import { tips } from '@/locales/tips';
import { addNutritionEntryToTracking } from '@/src/context/storage/nutrition/nutritionStorage';
import { FOOD_NUTRIENT_PROFILES } from '@/types/nutrition/foodProfiles';
import { scaleNutritionComposition } from '@/utils/nutritionComposition';

import { normalizeNutritionTargets } from '../normalizeNutritionTargets';
import { resolveDailyNutritionTargetDetails } from '../nutritionTargetProgress';

it('counts only lycopene from logged portions towards the 5 mg daily food goal', () => {
  const [target] = normalizeNutritionTargets(tips.find(tip => tip.id === 'lycopene')!);
  expect(target).toMatchObject({ trackingKey: 'lycopene', amount: 5, unit: 'mg', period: 'daily' });
  const dateKey = '2026-12-22';
  const dailyNutritionTracking = addNutritionEntryToTracking({}, dateKey, {
    ...scaleNutritionComposition(FOOD_NUTRIENT_PROFILES.cookedTomato, 1.65),
    id: 'tomato', name: 'Kokt tomat', type: 'food', recordedAt: dateKey + 'T12:00:00Z',
  });
  const result = resolveDailyNutritionTargetDetails({ target, dateKey, dailyNutritionTracking });
  expect(result.actual).toBeCloseTo(5.016, 4);
  expect(result.supplementActual).toBe(0);
});
