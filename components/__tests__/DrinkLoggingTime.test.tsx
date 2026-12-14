import { act, renderHook } from '@testing-library/react-native';

import { useSaveNutritionProduct } from '@/hooks/nutrition/useSaveNutritionProduct';
import { getDrinkProduct } from '@/locales/drinkCatalog';
import { toRecordedAt } from '@/utils/dateUtils';

jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

const mockAddNutrition = jest.fn().mockReturnValue({ id: 'nutrition-coffee' });
const mockAddDrink = jest.fn();
jest.mock('@/src/context/StorageContext', () => ({ useStorage: () => ({ addNutritionEntry: mockAddNutrition, addDrinkEntry: mockAddDrink }) }));
jest.mock('expo-haptics', () => ({ impactAsync: jest.fn().mockResolvedValue(undefined), ImpactFeedbackStyle: { Light: 'light' } }));

beforeEach(() => jest.clearAllMocks());

it('saves the selected drink time to both the drink and its nutrition entry on the journal day', async () => {
  const selectedDate = '2026-10-15';
  const time = new Date(2026, 9, 16, 20, 51);
  const product = getDrinkProduct('coffee', 'Coffee');
  const { result } = await renderHook(() => useSaveNutritionProduct({ selectedDate, onFoodSaved: jest.fn() }));
  await act(() => result.current(product, 200, 'drink', time));
  const recordedAt = toRecordedAt(selectedDate, time);
  expect(mockAddNutrition).toHaveBeenCalledWith(selectedDate, expect.objectContaining({ type: 'drink', recordedAt }));
  expect(mockAddDrink).toHaveBeenCalledWith(selectedDate, expect.objectContaining({ type: 'coffee', nutritionEntryId: 'nutrition-coffee', recordedAt }));
});

it('defaults to the current time when no time was provided', async () => {
  jest.useFakeTimers();
  try {
    jest.setSystemTime(new Date(2026, 9, 16, 12, 34));
    const { result } = await renderHook(() => useSaveNutritionProduct({ selectedDate: '2026-10-16', onFoodSaved: jest.fn() }));
    await act(() => result.current(getDrinkProduct('coffee', 'Coffee'), 200, 'drink'));
    expect(mockAddDrink).toHaveBeenCalledWith('2026-10-16', expect.objectContaining({ recordedAt: new Date().toISOString() }));
  } finally {
    jest.useRealTimers();
  }
});

it.each(['tea', 'energy_drink', 'sugar_free_energy_drink'] as const)('preserves caffeine information when logging %s', async type => {
  const { result } = await renderHook(() => useSaveNutritionProduct({ selectedDate: '2026-10-16', onFoodSaved: jest.fn() }));
  await act(() => result.current(getDrinkProduct(type, type), 200, 'drink'));
  expect(mockAddDrink).toHaveBeenCalledWith('2026-10-16', expect.objectContaining({ type, caffeinated: true }));
});

it('logs sugar-free energy drink macros and caffeine together', async () => {
  const { result } = await renderHook(() => useSaveNutritionProduct({ selectedDate: '2026-10-16', onFoodSaved: jest.fn() }));
  await act(() => result.current(getDrinkProduct('sugar_free_energy_drink', 'Sugar-free energy drink'), 250, 'drink'));
  expect(mockAddNutrition).toHaveBeenCalledWith('2026-10-16', expect.objectContaining({ carbohydrates: 0, caffeineMg: 80, glycemicIndex: undefined }));
  expect(mockAddDrink).toHaveBeenCalledWith('2026-10-16', expect.objectContaining({ type: 'sugar_free_energy_drink', caffeinated: true, amountMl: 250 }));
});

it('keeps a catalog drink GI reference unchanged while scaling its carbs', async () => {
  const { result } = await renderHook(() => useSaveNutritionProduct({ selectedDate: '2026-10-16', onFoodSaved: jest.fn() }));
  await act(() => result.current(getDrinkProduct('juice', 'Juice'), 200, 'drink'));
  expect(mockAddNutrition).toHaveBeenCalledWith('2026-10-16', expect.objectContaining({ carbohydrates: 21, glycemicIndex: 50, glycemicIndexIsEstimate: true }));
});

it('logs catalog milk as a drink with vitamin D and minerals scaled to the serving volume', async () => {
  const selectedDate = '2026-10-16';
  const { result } = await renderHook(() => useSaveNutritionProduct({ selectedDate, onFoodSaved: jest.fn() }));
  await act(() => result.current(getDrinkProduct('milk', 'Mjölk'), 250, 'drink'));

  expect(mockAddNutrition).toHaveBeenCalledWith(selectedDate, expect.objectContaining({
    type: 'drink',
    vitaminsByType: { vitamin_d: 0.0025 },
    mineralsByType: { calcium: 310, phosphorus: 347.5, potassium: 400, sodium: 90, iodine: expect.closeTo(0.055) },
  }));
  expect(mockAddDrink).toHaveBeenCalledWith(selectedDate, expect.objectContaining({ type: 'milk', amountMl: 250 }));
});

it.each([
  ['oat_drink', 0.0033, 312.5, 8.5],
  ['almond_drink', 0.001625, 375, 0.25],
] as const)('logs %s using Livsmedelsverket vitamin D and calcium values', async (type, vitaminD, calcium, sugarsGrams) => {
  const selectedDate = '2026-10-16';
  const { result } = await renderHook(() => useSaveNutritionProduct({ selectedDate, onFoodSaved: jest.fn() }));
  await act(() => result.current(getDrinkProduct(type, type), 250, 'drink'));

  expect(mockAddNutrition).toHaveBeenCalledWith(selectedDate, expect.objectContaining({
    type: 'drink',
    vitaminsByType: expect.objectContaining({ vitamin_d: expect.closeTo(vitaminD, 8) }),
    mineralsByType: expect.objectContaining({ calcium }),
    sugarsGrams,
    addedSugarGrams: 0,
  }));
  expect(mockAddDrink).toHaveBeenCalledWith(selectedDate, expect.objectContaining({ type, amountMl: 250 }));
});

it.each([
  ['coffee_with_milk', 68],
  ['tea_with_milk', 34],
] as const)('logs the selected milk volume and mixed nutrition for %s', async (type, caffeineMg) => {
  const selectedDate = '2026-10-16';
  const { result } = await renderHook(() => useSaveNutritionProduct({ selectedDate, onFoodSaved: jest.fn() }));
  expect(getDrinkProduct(type, type).milkAmountMl).toBe(30);

  await act(() => result.current(getDrinkProduct(type, type, 200, 50), 200, 'drink'));

  expect(mockAddDrink).toHaveBeenCalledWith(selectedDate, expect.objectContaining({ type, amountMl: 200, milkAmountMl: 50 }));
  expect(mockAddNutrition).toHaveBeenCalledWith(selectedDate, expect.objectContaining({
    caffeineMg,
    sugarsGrams: expect.closeTo(2.35),
    mineralsByType: expect.objectContaining({ calcium: 62 }),
    vitaminsByType: { vitamin_d: 0.0005 },
  }));
  expect(getDrinkProduct(type, type, 20, 50)).toMatchObject({ milkAmountMl: 20, caffeinated: false });
});
