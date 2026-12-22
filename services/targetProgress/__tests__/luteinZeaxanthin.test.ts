import { tips } from '@/locales/tips';
import { addNutritionEntryToTracking } from '@/src/context/storage/nutrition/nutritionStorage';
import { FOOD_NUTRIENT_PROFILES } from '@/types/nutrition/foodProfiles';
import { scaleNutritionComposition } from '@/utils/nutritionComposition';

import { normalizeNutritionTargets } from '../normalizeNutritionTargets';
import { resolveDailyNutritionTargetDetails } from '../nutritionTargetProgress';

it('combines catalog food and both supplement components in mg for the selected day', () => {
  const tip = tips.find(item => item.id === 'lutein_zeaxanthin_eye_health')!;
  const [target] = normalizeNutritionTargets(tip);
  expect(tip.areas.map(area => area.id)).toEqual(expect.arrayContaining(['energy', 'longevity']));
  expect(target).toMatchObject({ trackingKey: 'lutein_zeaxanthin', period: 'daily', amount: 6, unit: 'mg' });
  const dateKey = '2026-12-22';
  const dailyNutritionTracking = addNutritionEntryToTracking({}, dateKey, {
    ...scaleNutritionComposition(FOOD_NUTRIENT_PROFILES.corn, 0.5),
    id: 'corn', type: 'food', name: 'Majs', recordedAt: dateKey + 'T12:00:00Z',
  });
  const takenDates = {
    [dateKey]: [
      { id: 'lutein', name: 'Lutein', quantity: '2', unit: 'mg', time: '08:00' },
      { id: 'zeaxanthin', name: 'Zeaxantin', quantity: '500', unit: 'μg', time: '08:00' },
      { id: 'vitaminC', name: 'C', quantity: '50', unit: 'mg', time: '08:00' },
    ],
  };
  const totals = resolveDailyNutritionTargetDetails({ target, dateKey, dailyNutritionTracking, takenDates });
  expect(totals.foodActual).toBeCloseTo(0.453, 5);
  expect(totals.supplementActual).toBe(2.5);
  expect(totals.actual).toBeCloseTo(2.953, 5);
});
