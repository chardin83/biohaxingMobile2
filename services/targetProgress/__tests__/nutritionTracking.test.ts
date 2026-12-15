import { tips } from '@/locales/tips';
import { normalizeNutritionTargets } from '@/services/targetProgress/normalizeNutritionTargets';
import { resolveNutritionTarget } from '@/services/targetProgress/nutritionTargetProgress';
import { aggregateWeeklyNutritionTracking, getWeeklyNutritionValueCount } from '@/services/targetProgress/nutritionTracking';
import type { WeeklyNutritionTracking } from '@/src/context/storage/nutrition/nutritionTypes';
import { getNutritionTrackingAnalysis } from '@/utils/nutritionTrackingPrompt';

it('uses the same unique plant list and count for weekly history and journal targets', () => {
  const weekly: WeeklyNutritionTracking = {
    '2026-10-19': [
      {
        nutritionEntryId: '1',
        date: '2026-10-20',
        signals: { unique_plants: [{ en: 'oat', local: 'Havre' }], vegetable_colors: [{ en: 'green', local: 'Grön' }], meals: 1 },
      },
      {
        nutritionEntryId: '2',
        date: '2026-10-21',
        signals: {
          unique_plants: [
            { en: ' OAT ', local: 'Havrekli' },
            { en: 'orange', local: 'Apelsin' },
          ],
          vegetable_colors: [{ en: 'Green', local: 'Green' }],
          meals: 2,
        },
      },
    ],
  };
  const aggregated = aggregateWeeklyNutritionTracking(weekly, '2026-10-19');
  expect(aggregated.unique_plants).toEqual([
    { en: 'oat', local: 'Havre' },
    { en: 'orange', local: 'Apelsin' },
  ]);
  expect(aggregated.vegetable_colors).toEqual([{ en: 'green', local: 'Grön' }]);
  for (const trackingKey of ['unique_plants', 'vegetable_colors', 'meals']) {
    const historyCount = getWeeklyNutritionValueCount(aggregated[trackingKey]);
    const journalCount = resolveNutritionTarget({
      target: { source: 'nutrition', trackingKey, period: 'weekly', unit: 'items', amount: 30 },
      selectedDate: '2026-10-24',
      dailyNutritionTracking: {},
      weeklyNutritionTracking: weekly,
    });
    expect(historyCount).toBe(journalCount);
  }
  expect(getWeeklyNutritionValueCount(aggregated.unique_plants)).toBe(2);
  expect(aggregated.meals).toBe(3);
  weekly['2026-10-19'].shift();
  expect(aggregateWeeklyNutritionTracking(weekly, '2026-10-19').unique_plants).toEqual([
    { en: ' OAT ', local: 'Havrekli' },
    { en: 'orange', local: 'Apelsin' },
  ]);
});

it('handles missing values, empty identities, and translated fallback identities consistently', () => {
  expect(getWeeklyNutritionValueCount(undefined)).toBe(0);
  expect(getWeeklyNutritionValueCount(Number.NaN)).toBe(0);
  expect(
    getWeeklyNutritionValueCount([
      { en: '', local: '' },
      { en: '', local: ' Havre ' },
      { en: '', local: 'havre' },
    ])
  ).toBe(1);
});

it('counts only the selected day for the pectin-rich fruit gram target', () => {
  const trackingKey = 'pectin_rich_fruit_grams';
  const weeklyNutritionTracking: WeeklyNutritionTracking = {
    '2026-10-19': [
      { nutritionEntryId: 'apple', date: '2026-10-20', signals: { [trackingKey]: 100 } },
      { nutritionEntryId: 'berries', date: '2026-10-20', signals: { [trackingKey]: 50 } },
      { nutritionEntryId: 'previous', date: '2026-10-19', signals: { [trackingKey]: 80 } },
    ],
  };

  expect(
    resolveNutritionTarget({
      target: { source: 'nutrition', trackingKey, period: 'daily', unit: 'g', amount: 150, labelGroup: 'weeklyTrackingLabels' },
      selectedDate: '2026-10-20',
      dailyNutritionTracking: {},
      weeklyNutritionTracking,
    })
  ).toBe(150);
});

it('asks AI for fruit grams while keeping catalog tracking available independently', () => {
  const plan = [{ tipId: 'pectin_fruit_berries' }];
  const key = 'pectin_rich_fruit_grams';
  expect(getNutritionTrackingAnalysis(plan, true).targets).toEqual([
    expect.objectContaining({ key, unit: 'count', amount: 150, aiInstruction: expect.stringContaining('confirmed edible grams') }),
  ]);
  const local = getNutritionTrackingAnalysis(plan, false);
  expect(local.keys.has(key)).toBe(true);
  expect(local.targets).toEqual([]);
});

it('counts distinct blueberry days while keeping meal analysis in grams', () => {
  const plan = [{ tipId: 'blueberries_gut' }];
  expect(getNutritionTrackingAnalysis(plan, true).targets).toEqual([expect.objectContaining({ key: 'blueberry_grams', amount: 150 })]);
  expect(getNutritionTrackingAnalysis(plan, false).keys.has('blueberry_grams')).toBe(true);
  const [target] = normalizeNutritionTargets(tips.find(tip => tip.id === 'blueberries_gut')!);
  expect(target).toMatchObject({ period: 'weekly', unit: 'count', amount: 3 });
  const week = '2026-10-19';
  const weeklyNutritionTracking: WeeklyNutritionTracking = {
    [week]: [
      { nutritionEntryId: 'breakfast', date: week, signals: { blueberry_grams: 75, pectin_rich_fruit_grams: 100 } },
      { nutritionEntryId: 'snack', date: week, signals: { blueberry_grams: 75 } },
      { nutritionEntryId: 'large', date: '2026-10-20', signals: { blueberry_grams: 450 } },
      { nutritionEntryId: 'small', date: '2026-10-21', signals: { blueberry_grams: 149 } },
    ],
  };
  const count = (selectedDate: string) => resolveNutritionTarget({ target, selectedDate, dailyNutritionTracking: {}, weeklyNutritionTracking });
  expect(count('2026-10-21')).toBe(2);
  weeklyNutritionTracking[week].push({ nutritionEntryId: 'extra', date: '2026-10-21', signals: { blueberry_grams: 1 } });
  expect(count('2026-10-21')).toBe(3);
  expect(count('2026-10-26')).toBe(0);
});
