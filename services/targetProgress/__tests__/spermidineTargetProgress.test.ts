import { addNutritionEntryToTracking } from '@/src/context/storage/nutrition/nutritionStorage';
import { tips } from '@/locales/tips';
import { FOOD_SUPPLEMENTARY_PROFILES } from '@/types/nutrition/foodCatalogSupplementary';
import { extractStructuredAnalysis } from '@/utils/analyzeNutrition';
import { scaleNutritionComposition } from '@/utils/nutritionComposition';

import { normalizeNutritionTargets } from '../normalizeNutritionTargets';
import { resolveDailyNutritionTargetDetails } from '../nutritionTargetProgress';

const date = '2026-11-08';
const macros = { protein: 0, calories: 0, carbohydrates: 0, fat: 0, fiber: 0 };

it('counts CoQ10 from food and the matching supplement toward the 100 mg daily target', () => {
  const [target] = normalizeNutritionTargets(tips.find(item => item.id === 'coq10')!);
  const steak = scaleNutritionComposition({ ...macros, ...FOOD_SUPPLEMENTARY_PROFILES.beef }, 1.2);
  const dailyNutritionTracking = addNutritionEntryToTracking({}, date, {
    ...steak, id: 'beef', name: 'Grilled steak', recordedAt: `${date}T12:00:00Z`, type: 'food',
  });
  const takenDates = {
    [date]: [
      { id: 'coenzymeQ10', name: 'Coenzyme Q10', quantity: '100', unit: 'mg', time: '08:00' },
      { id: 'vitaminC', name: 'Vitamin C', quantity: '500', unit: 'mg', time: '08:00' },
    ],
  };

  expect(target).toMatchObject({ trackingKey: 'coq10', period: 'daily', amount: 100, unit: 'mg' });
  expect(resolveDailyNutritionTargetDetails({ target, dateKey: date, dailyNutritionTracking, takenDates }))
    .toEqual({ foodActual: 3, supplementActual: 100, actual: 103 });
});

it('adds portion-scaled food and the logged active amount of spermidine on the same day', () => {
  const tip = tips.find(item => item.id === 'spermidine')!;
  const [target] = normalizeNutritionTargets(tip);
  const soybeans = scaleNutritionComposition({ ...macros, ...FOOD_SUPPLEMENTARY_PROFILES.soybeans }, 0.5);
  const dailyNutritionTracking = addNutritionEntryToTracking({}, date, {
    ...soybeans, id: 'soybeans', name: 'Soybeans', recordedAt: `${date}T12:00:00Z`, type: 'food',
  });
  const takenDates = {
    [date]: [
      { id: 'spermidine', name: 'Spermidine', quantity: '2500', unit: 'μg', time: '08:00' },
      { id: 'vitaminC', name: 'Vitamin C', quantity: '500', unit: 'mg', time: '08:00' },
    ],
  };

  expect(target).toMatchObject({ period: 'daily', amount: 5, unit: 'mg' });
  expect(resolveDailyNutritionTargetDetails({ target, dateKey: date, dailyNutritionTracking, takenDates }))
    .toEqual({ foodActual: 2.55, supplementActual: 2.5, actual: 5.05 });
  expect(resolveDailyNutritionTargetDetails({ target, dateKey: '2026-11-09', dailyNutritionTracking, takenDates }).actual).toBe(0);
});

it('reads fractional spermidine from AI meal analysis and skips invalid values', () => {
  expect(extractStructuredAnalysis({
    nutrition: { calories: 200 },
    nutritionDetails: { spermidineMg: 1.25 },
  }, null)?.spermidineMg).toBe(1.25);
  expect(extractStructuredAnalysis({
    nutrition: { calories: 200, spermidineMg: -1 },
  }, null)?.spermidineMg).toBeUndefined();
});

it('reads estimated CoQ10 from image analysis without filling in unknown values', () => {
  expect(extractStructuredAnalysis({ nutrition: { calories: 200, coq10Mg: 1.25 } }, null)?.vitaminLikeByType)
    .toEqual({ coq10: 1.25 });
  expect(extractStructuredAnalysis({ nutrition: { calories: 200, coq10Mg: 0 } }, null)?.vitaminLikeByType)
    .toEqual({ coq10: 0 });
  expect(extractStructuredAnalysis({ nutrition: { calories: 200, coq10Mg: -1 } }, null)?.vitaminLikeByType)
    .toBeUndefined();
  expect(extractStructuredAnalysis({ nutrition: { calories: 200 } }, null)?.vitaminLikeByType)
    .toBeUndefined();
});

it('counts analyzed and catalog ergothioneine toward the daily food target', () => {
  const [target] = normalizeNutritionTargets(tips.find(item => item.id === 'ergothioneine')!);
  const analyzed = extractStructuredAnalysis({ nutrition: { calories: 200, ergothioneineMg: 1.25 } }, null);
  const shiitake = scaleNutritionComposition({ ...macros, ...FOOD_SUPPLEMENTARY_PROFILES.shiitakeMushrooms }, 0.5);
  const recordedAt = `${date}T12:00:00Z`;
  const tracking = addNutritionEntryToTracking({}, date, { ...macros, ...analyzed, id: 'meal', name: 'Meal', type: 'meal', recordedAt });
  const dailyNutritionTracking = addNutritionEntryToTracking(tracking, date, {
    ...shiitake, id: 'shiitake', name: 'Shiitake', type: 'food', recordedAt,
  });

  expect(target).toMatchObject({ trackingKey: 'ergothioneine', period: 'daily', amount: 5, unit: 'mg' });
  expect(resolveDailyNutritionTargetDetails({ target, dateKey: date, dailyNutritionTracking }).actual).toBeCloseTo(6.85);
});
