import type { PlanTipEntry } from '@/app/context/storage/plans/planTypes';

import { getNutritionPlansForDate } from '../nutritionPlansForDate';

it('shows a nutrition target only during the periods it belonged to the plan', () => {
  const original: PlanTipEntry = {
    id: 'plan-pectin-fruit-berries',
    tipId: 'pectin_fruit_berries',
    planCategory: 'nutrition',
    startedAt: '2026-11-05T12:00:00',
    createdBy: 'user',
    editedBy: 'user',
    editedAt: '2026-11-05T12:00:00',
  };
  const archived = [{ ...original, endedAt: '2026-11-08T12:00:00' }];
  const active = [{ ...original, startedAt: '2026-11-10T12:00:00' }];

  expect(getNutritionPlansForDate('2026-11-04', active, archived)).toEqual([]);
  expect(getNutritionPlansForDate('2026-11-05', active, archived)).toEqual(archived);
  expect(getNutritionPlansForDate('2026-11-08', active, archived)).toEqual(archived);
  expect(getNutritionPlansForDate('2026-11-09', active, archived)).toEqual([]);
  expect(getNutritionPlansForDate('2026-11-10', active, archived)).toEqual(active);
});
