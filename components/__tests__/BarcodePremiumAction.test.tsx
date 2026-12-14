import { act, fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import ProductAmountBottomSheet, { type ProductAmountBottomSheetRef } from '../journal/ProductAmountBottomSheet';

const mockScrollTo = jest.fn();
let mockAmount = 200;
let mockRemaining = 3;
let mockPremium = false;
jest.mock('@/constants/Premium', () => ({
  get PREMIUM() {
    return mockPremium;
  },
}));
jest.mock('@/services/nutrition/photoAnalysisQuota', () => ({ getFreePhotoAnalysesRemaining: async () => mockRemaining }));
beforeEach(() => {
  jest.useFakeTimers();
  mockRemaining = 3;
  mockPremium = false;
  mockAmount = 200;
  mockScrollTo.mockClear();
});
afterEach(() => { jest.clearAllTimers(); jest.useRealTimers(); });
jest.mock('@/services/gptServices', () => ({
  ALCOHOL_TYPES: ['red_wine', 'white_wine', 'beer', 'spirits', 'oak_aged_spirits'],
  isAlcohol: (type: string) => ['red_wine', 'white_wine', 'beer', 'spirits', 'oak_aged_spirits'].includes(type),
}));

jest.mock('@gorhom/bottom-sheet', () => {
  const ReactModule = require('react');
  const { View } = require('react-native');
  return {
    BottomSheetModal: ReactModule.forwardRef(({ children }: any, ref: any) => {
      ReactModule.useImperativeHandle(ref, () => ({ present: jest.fn(), dismiss: jest.fn() }));
      return <View>{children}</View>;
    }),
    BottomSheetScrollView: ReactModule.forwardRef(({ children, ...props }: any, ref: any) => {
      ReactModule.useImperativeHandle(ref, () => ({ scrollTo: mockScrollTo }));
      return <View {...props}>{children}</View>;
    }),
  };
});
jest.mock('expo-router/react-navigation', () => ({ useTheme: () => ({ colors: { error: '#ff0000', border: '#cccccc' } }) }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'sv' } }) }));
jest.mock('../ui/BottomSheetDesign', () => ({ useBottomSheetDesign: () => ({}) }));
jest.mock('../ThemedText', () => ({ ThemedText: require('react-native').Text }));
jest.mock('../NutritionBreakdown', () => () => null);
jest.mock('../ui/IconSymbol', () => ({ IconSymbol: () => null }));
jest.mock('../ui/Notice', () => ({ message }: any) => {
  const { Text } = require('react-native');
  return <Text>{message}</Text>;
});
jest.mock('../ui/inputs/DateTimeInput', () => ({ DateTimeInput: () => null }));
jest.mock('../NumberStepper', () => ({
  __esModule: true,
  default: ({ value, onChange, accessibilityLabel }: any) => {
    const { Text } = require('react-native');
    return (
      <Text accessibilityLabel={accessibilityLabel} onPress={() => onChange(mockAmount)}>
        {value ?? 'amount'}
      </Text>
    );
  },
}));
jest.mock('@/locales/drinkCatalog', () => ({ getDrinkImage: jest.fn() }));

const product = {
  barcode: '1234567890123',
  name: 'Yoghurt',
  brand: 'Test',
  ingredientsText: 'Mjölk, bakteriekultur',
  productType: 'food' as const,
  nutrition: { caloriesPer100g: 60, proteinPer100g: 4 },
};

test('sends the selected barcode product and portion to Premium analysis without saving first', async () => {
  const ref = React.createRef<ProductAmountBottomSheetRef>();
  const onSave = jest.fn();
  const onAnalyzePremium = jest.fn();
  const screen = await render(<ProductAmountBottomSheet ref={ref} onSave={onSave} onAnalyzePremium={onAnalyzePremium} />);
  await act(() => ref.current?.present(product));
  await fireEvent.press(screen.getByLabelText('journal:nutritionLogger.barcodeProduct.amount'));
  await act(async () => {
    await fireEvent.press(screen.getByText('journal:nutritionLogger.barcodeProduct.analyzePremium'));
  });
  expect(onAnalyzePremium).toHaveBeenCalledWith(product, 200, 'food', expect.any(Date));
  expect(onSave).not.toHaveBeenCalled();
});

test('normal barcode saving stays available and catalog foods do not offer barcode enrichment', async () => {
  const ref = React.createRef<ProductAmountBottomSheetRef>();
  const onSave = jest.fn();
  const screen = await render(<ProductAmountBottomSheet ref={ref} onSave={onSave} onAnalyzePremium={jest.fn()} />);
  await act(() => ref.current?.present(product));
  await fireEvent.press(screen.getByText('journal:nutritionLogger.barcodeProduct.add'));
  await act(() => jest.advanceTimersByTime(50));
  expect(onSave).toHaveBeenCalledWith(product, 100, 'food', undefined);
  await act(() => ref.current?.present({ ...product, fromCatalog: true }));
  expect(screen.queryByText('journal:nutritionLogger.barcodeProduct.analyzePremium')).toBeNull();
});

test('opens the Premium purchase sheet instead of analyzing when all trials are used', async () => {
  mockRemaining = 0;
  const ref = React.createRef<ProductAmountBottomSheetRef>();
  const analyze = jest.fn();
  const discover = jest.fn();
  const screen = await render(<ProductAmountBottomSheet ref={ref} onSave={jest.fn()} onAnalyzePremium={analyze} onDiscoverPremium={discover} />);
  await act(() => ref.current?.present(product));
  await act(async () => {
    await fireEvent.press(screen.getByText('journal:nutritionLogger.barcodeProduct.analyzePremium'));
  });
  expect(discover).toHaveBeenCalledTimes(1);
  expect(analyze).not.toHaveBeenCalled();
});

test('Premium users can analyze even with no trials remaining', async () => {
  mockRemaining = 0;
  mockPremium = true;
  const ref = React.createRef<ProductAmountBottomSheetRef>();
  const analyze = jest.fn();
  const discover = jest.fn();
  const screen = await render(<ProductAmountBottomSheet ref={ref} onSave={jest.fn()} onAnalyzePremium={analyze} onDiscoverPremium={discover} />);
  await act(() => ref.current?.present(product));
  await act(async () => {
    await fireEvent.press(screen.getByText('journal:nutritionLogger.barcodeProduct.analyzePremium'));
  });
  expect(analyze).toHaveBeenCalledTimes(1);
  expect(discover).not.toHaveBeenCalled();
});

test('warns about conflicting energy and saves the manually entered kcal value', async () => {
  const ref = React.createRef<ProductAmountBottomSheetRef>();
  const onSave = jest.fn();
  const screen = await render(<ProductAmountBottomSheet ref={ref} onSave={onSave} />);
  await act(() => ref.current?.present({ ...product, nutrition: { ...product.nutrition, caloriesPer100g: 463, energyKjPer100g: 194 } }));
  expect(screen.getByText('journal:nutritionLogger.barcodeProduct.energyConflict')).toBeTruthy();
  await fireEvent.press(screen.getByLabelText('journal:nutritionLogger.barcodeProduct.editCalories'));
  await fireEvent.press(screen.getByText('journal:nutritionLogger.barcodeProduct.add'));
  await act(() => jest.advanceTimersByTime(50));
  expect(onSave).toHaveBeenCalledWith(
    expect.objectContaining({ nutrition: expect.objectContaining({ caloriesPer100g: 200, energyKjPer100g: expect.any(Number) }) }),
    100,
    'food',
    undefined
  );
  expect(onSave.mock.calls[0][0].nutrition.energyKjPer100g).toBeCloseTo(836.8);
  await act(() => ref.current?.present(product));
  expect(screen.queryByText('journal:nutritionLogger.barcodeProduct.energyConflict')).toBeNull();
  await fireEvent.press(screen.getByText('journal:nutritionLogger.barcodeProduct.add'));
  await act(() => jest.advanceTimersByTime(50));
  expect(onSave).toHaveBeenLastCalledWith(product, 100, 'food', undefined);
});

test.each([
  { quantityValue: 250, quantityUnit: 'ml', expected: 250 },
  { servingSize: '12 OZA (355 ml)', expected: 355 },
])('starts a scanned drink at its known volume: $expected ml', async ({ expected, ...volume }) => {
  const ref = React.createRef<ProductAmountBottomSheetRef>();
  const onSave = jest.fn();
  const screen = await render(<ProductAmountBottomSheet ref={ref} onSave={onSave} />);
  await act(() => ref.current?.present({ ...product, productType: 'drink', ...volume }));
  await fireEvent.press(screen.getByText('journal:nutritionLogger.barcodeProduct.add'));
  await act(() => jest.advanceTimersByTime(50));
  expect(onSave).toHaveBeenCalledWith(expect.objectContaining(volume), expected, 'drink', expect.any(Date));
});

test('keeps Premium clickable and marks and scrolls to the required type after submitting', async () => {
  mockPremium = true;
  mockRemaining = 0;
  const ref = React.createRef<ProductAmountBottomSheetRef>();
  const analyze = jest.fn();
  const screen = await render(<ProductAmountBottomSheet ref={ref} onSave={jest.fn()} onAnalyzePremium={analyze} />);
  await act(() => ref.current?.present({ ...product, productType: undefined }));
  const buttonName = 'journal:nutritionLogger.barcodeProduct.analyzePremium';
  expect(screen.getByRole('button', { name: buttonName }).props.accessibilityState.disabled).toBe(false);
  expect(screen.queryByText('labeledInput.requiredError')).toBeNull();
  await fireEvent(screen.getByText('journal:nutritionLogger.barcodeProduct.type').parent!, 'layout', { nativeEvent: { layout: { y: 420 } } });
  await fireEvent.press(screen.getByText(buttonName));
  expect(analyze).not.toHaveBeenCalled();
  expect(screen.getByText('labeledInput.requiredError')).toBeTruthy();
  expect(screen.getByText('journal:nutritionLogger.barcodeProduct.type').props.style).toEqual({ color: '#ff0000' });
  expect(mockScrollTo).toHaveBeenCalledWith({ y: 404, animated: true });
  await fireEvent.press(screen.getByText('journal:nutritionLogger.barcodeProduct.drink'));
  expect(screen.queryByText('labeledInput.requiredError')).toBeNull();
  await fireEvent.press(screen.getByText(buttonName));
  expect(analyze).toHaveBeenCalledWith(expect.objectContaining({ barcode: product.barcode }), 100, 'drink', expect.any(Date));
});

test('validates missing type on Add and clears validation for a newly opened product', async () => {
  const ref = React.createRef<ProductAmountBottomSheetRef>();
  const save = jest.fn();
  const screen = await render(<ProductAmountBottomSheet ref={ref} onSave={save} />);
  await act(() => ref.current?.present({ ...product, productType: undefined }));
  await fireEvent.press(screen.getByText('journal:nutritionLogger.barcodeProduct.add'));
  await act(() => jest.advanceTimersByTime(50));
  expect(save).not.toHaveBeenCalled();
  expect(screen.getByText('labeledInput.requiredError')).toBeTruthy();
  await act(() => ref.current?.present({ ...product, productType: undefined }));
  expect(screen.queryByText('labeledInput.requiredError')).toBeNull();
  await fireEvent.press(screen.getByText('journal:nutritionLogger.barcodeProduct.meal'));
  await fireEvent.press(screen.getByText('journal:nutritionLogger.barcodeProduct.add'));
  await act(() => jest.advanceTimersByTime(50));
  expect(save).toHaveBeenCalledWith(expect.anything(), 100, 'food', undefined);
});

test('keeps actions clickable with zero amount and shows inline validation on submit', async () => {
  mockAmount = 0;
  const ref = React.createRef<ProductAmountBottomSheetRef>();
  const analyze = jest.fn();
  const screen = await render(<ProductAmountBottomSheet ref={ref} onSave={jest.fn()} onAnalyzePremium={analyze} />);
  await act(() => ref.current?.present(product));
  await fireEvent.press(screen.getByLabelText('journal:nutritionLogger.barcodeProduct.amount'));
  const buttonName = 'journal:nutritionLogger.barcodeProduct.analyzePremium';
  expect(screen.getByRole('button', { name: buttonName }).props.accessibilityState.disabled).toBe(false);
  await fireEvent.press(screen.getByText(buttonName));
  expect(analyze).not.toHaveBeenCalled();
  expect(screen.getByText('journal:nutritionLogger.barcodeProduct.enterPositiveAmount')).toBeTruthy();
});

test('blocks rapid repeated saves until a new product is presented', async () => {
  const ref = React.createRef<ProductAmountBottomSheetRef>();
  const onSave = jest.fn();
  const screen = await render(<ProductAmountBottomSheet ref={ref} onSave={onSave} />);
  await act(() => ref.current?.present(product));
  const button = screen.getByText('journal:nutritionLogger.barcodeProduct.add');
  await act(async () => {
    await fireEvent.press(button);
    await fireEvent.press(button);
  });
  expect(onSave).not.toHaveBeenCalled();
  expect(screen.getByTestId('nutrition-product-saving')).toBeTruthy();
  const lockedButton = screen.getByTestId('nutrition-product-save-locked');
  expect(lockedButton.props.onPress).toBeUndefined();
  await fireEvent.press(lockedButton);
  await fireEvent.press(lockedButton);
  expect(onSave).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'journal:nutritionLogger.barcodeProduct.add' }).props.accessibilityState.disabled).toBe(true);
  await act(() => jest.advanceTimersByTime(50));
  expect(onSave).toHaveBeenCalledTimes(1);
  await act(() => ref.current?.present(product));
  await fireEvent.press(screen.getByText('journal:nutritionLogger.barcodeProduct.add'));
  await act(() => jest.advanceTimersByTime(50));
  expect(onSave).toHaveBeenCalledTimes(2);
});

test('raises drink carbohydrates to the sugar amount and blocks a lower total', async () => {
  const ref = React.createRef<ProductAmountBottomSheetRef>();
  const onSave = jest.fn();
  const screen = await render(<ProductAmountBottomSheet ref={ref} onSave={onSave} />);
  await act(() => ref.current?.present({
    ...product,
    productType: 'drink',
    nutrition: { carbohydratesPer100g: 10, sugarsPer100g: 8 },
  }));

  expect(screen.queryByLabelText('journal:nutritionLogger.sugarsPer100ml')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'journal:nutritionLogger.carbohydratesAndSugars' }));
  mockAmount = 12;
  await fireEvent.press(screen.getByLabelText('journal:nutritionLogger.sugarsPer100ml'));
  mockAmount = 9;
  await fireEvent.press(screen.getByLabelText('journal:nutritionLogger.carbohydratesPer100ml'));
  await fireEvent.press(screen.getByText('journal:nutritionLogger.barcodeProduct.add'));
  await act(() => jest.advanceTimersByTime(50));

  expect(onSave).toHaveBeenCalledWith(
    expect.objectContaining({ nutrition: expect.objectContaining({ carbohydratesPer100g: 12, sugarsPer100g: 12 }) }),
    100,
    'drink',
    expect.any(Date)
  );
});

test('edits sugars and carbohydrates per 100 g in catalog food composition', async () => {
  const ref = React.createRef<ProductAmountBottomSheetRef>();
  const onSave = jest.fn();
  const screen = await render(<ProductAmountBottomSheet ref={ref} onSave={onSave} />);
  await act(() => ref.current?.present({
    ...product,
    fromCatalog: true,
    composition: { calories: 60, protein: 4, carbohydrates: 10, fat: 0, fiber: 0, sugarsGrams: 8 },
  }));

  await fireEvent.press(screen.getByRole('button', { name: 'journal:nutritionLogger.carbohydratesAndSugars' }));
  mockAmount = 12;
  await fireEvent.press(screen.getByLabelText('journal:nutritionLogger.sugarsPer100g'));
  await fireEvent.press(screen.getByText('journal:nutritionLogger.barcodeProduct.add'));
  await act(() => jest.advanceTimersByTime(50));

  expect(onSave).toHaveBeenCalledWith(
    expect.objectContaining({ composition: expect.objectContaining({ carbohydrates: 12, sugarsGrams: 12 }) }),
    100,
    'food',
    undefined
  );
});


test('prefills scanned food sugars from its label and saves a correction', async () => {
  const ref = React.createRef<ProductAmountBottomSheetRef>();
  const onSave = jest.fn();
  const screen = await render(<ProductAmountBottomSheet ref={ref} onSave={onSave} />);
  await act(() => ref.current?.present({
    ...product,
    nutrition: { carbohydratesPer100g: 18, sugarsPer100g: 14.2 },
  }));

  await fireEvent.press(screen.getByRole('button', { name: 'journal:nutritionLogger.carbohydratesAndSugars' }));
  const sugars = screen.getByLabelText('journal:nutritionLogger.sugarsPer100g');
  expect(sugars).toHaveTextContent('14.2');
  mockAmount = 9.5;
  await fireEvent.press(sugars);
  await fireEvent.press(screen.getByText('journal:nutritionLogger.barcodeProduct.add'));
  await act(() => jest.advanceTimersByTime(50));

  expect(onSave).toHaveBeenCalledWith(
    expect.objectContaining({ nutrition: expect.objectContaining({ carbohydratesPer100g: 18, sugarsPer100g: 9.5 }) }),
    100,
    'food',
    undefined
  );
});
