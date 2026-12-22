import { act, renderHook, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';

import { NutritionAnalyze } from '@/services/gptServices';
import { refundFreePhotoAnalysis, reserveFreePhotoAnalysis } from '@/services/nutrition/photoAnalysisQuota';
import { extractAndValidateNutritionAnalysis } from '@/utils/analyzeNutrition';

import { useNutritionAnalysis } from '../useNutritionAnalysis';

jest.mock('expo-image-picker', () => ({}));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'sv' } }) }));
jest.mock('@/constants/Premium', () => ({ PREMIUM: false }));
jest.mock('@/services/gptServices', () => ({ NutritionAnalyze: jest.fn() }));
jest.mock('@/services/nutrition/photoAnalysisQuota', () => ({ reserveFreePhotoAnalysis: jest.fn(), refundFreePhotoAnalysis: jest.fn() }));
jest.mock('@/utils/analyzeNutrition', () => ({ extractAndValidateNutritionAnalysis: jest.fn() }));

const file = { uri: 'file:///meal.jpg', name: 'meal.jpg', type: 'image/jpeg' };
const params = {
  selectedDate: '2020-01-01',
  trackingPrompt: '',
  trackingTargets: [],
  activeTrackingKeys: new Set<string>(),
  clearSelectedNutrition: jest.fn(),
  presentAnalysisSheet: jest.fn(),
  dismissAnalysisSheet: jest.fn(),
};

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(refundFreePhotoAnalysis).mockResolvedValue(true);
  jest.mocked(reserveFreePhotoAnalysis).mockResolvedValue(true);
  jest.mocked(extractAndValidateNutritionAnalysis).mockReturnValue(null);
});

test('waits for confirmation and sends corrected foods only in the nutrition request', async () => {
  jest
    .mocked(NutritionAnalyze)
    .mockResolvedValueOnce({
      type: 'identification',
      mealName: 'Nötköttsgryta med potatismos',
      detectedFoods: [
        { name: 'Lax', amount: 125, unit: 'g' as const },
        { name: 'Ris', amount: 150, unit: 'g' as const },
      ],
    })
    .mockResolvedValueOnce({
      type: 'nutrition',
      analyzedFoods: [
        { name: 'Tofu', amount: 100, unit: 'g' as const },
        { name: 'Potatis', amount: 150, unit: 'g' as const },
      ],
    });
  const { result } = await renderHook(() => useNutritionAnalysis(params));
  const label = { ...file, uri: 'file:///label.jpg' };
  await act(() => result.current.handleAnalyzePackaging(file, '', label));
  await waitFor(() =>
    expect(result.current.foodReviewFoods).toEqual([
      { name: 'Lax', amount: 125, unit: 'g' as const },
      { name: 'Ris', amount: 150, unit: 'g' as const },
    ])
  );
  expect(NutritionAnalyze).toHaveBeenCalledTimes(1);
  expect(NutritionAnalyze).toHaveBeenLastCalledWith(
    expect.objectContaining({ stage: 'identify', confirmedFoods: undefined, uri: file.uri, ingredientListUri: label.uri })
  );
  expect(reserveFreePhotoAnalysis).not.toHaveBeenCalled();
  expect(extractAndValidateNutritionAnalysis).not.toHaveBeenCalled();
  await act(() =>
    result.current.setFoodReviewFoods([
      { name: 'Tofu', amount: 100, unit: 'g' as const },
      { name: 'Potatis', amount: 150, unit: 'g' as const },
    ])
  );
  await act(() => result.current.confirmFoods());
  await waitFor(() => expect(NutritionAnalyze).toHaveBeenCalledTimes(2));
  expect(jest.mocked(NutritionAnalyze).mock.lastCall?.[0]).not.toHaveProperty('uri');
  expect(jest.mocked(NutritionAnalyze).mock.lastCall?.[0]).not.toHaveProperty('ingredientListUri');
  expect(NutritionAnalyze).toHaveBeenLastCalledWith(
    expect.objectContaining({
      stage: 'analyze',
      analysisTier: 'trial',
      confirmedFoods: [
        { name: 'Tofu', amount: 100, unit: 'g' as const },
        { name: 'Potatis', amount: 150, unit: 'g' as const },
      ],
    })
  );
  expect(reserveFreePhotoAnalysis).toHaveBeenCalledTimes(1);
  expect(NutritionAnalyze).toHaveBeenLastCalledWith(expect.objectContaining({ mealName: 'Nötköttsgryta med potatismos' }));
});

test('canceling identification never starts nutrition analysis', async () => {
  jest.mocked(NutritionAnalyze).mockResolvedValueOnce({ type: 'identification', mealName: 'Nötköttsgryta med potatismos', detectedFoods: [] });
  const { result } = await renderHook(() => useNutritionAnalysis(params));
  await act(() => result.current.handleAnalyzePackaging(file, '', null));
  await waitFor(() => expect(result.current.foodReviewFoods).toEqual([]));
  await act(() => result.current.confirmFoods());
  await act(() => result.current.setFoodReviewFoods(null));
  expect(NutritionAnalyze).toHaveBeenCalledTimes(1);
  expect(reserveFreePhotoAnalysis).not.toHaveBeenCalled();
});

test('keeps edited weights and added ingredients in the final review and when reopening it', async () => {
  jest.mocked(extractAndValidateNutritionAnalysis).mockReturnValue({
    analysis: { name: 'Lunch', calories: 450, protein: 30, carbohydrates: 40, fat: 15, fiber: 5 },
    mealWeeklyTrackingSignals: {},
    evidence: { sources: [], inferred: [], confidence: 'medium' },
    aiResponseDescription: 'An old description without the extra ingredient',
    evidenceMessage: '',
  });
  jest
    .mocked(NutritionAnalyze)
    .mockResolvedValueOnce({
      type: 'identification',
      mealName: 'Nötköttsgryta med potatismos',
      detectedFoods: [{ name: 'Nötfärs', amount: 150, unit: 'g' as const }],
    })
    .mockResolvedValueOnce({
      type: 'nutrition',
      analyzedFoods: [
        { name: 'Nötfärs', amount: 200, unit: 'g' as const, preparation: 'i gryta' },
        { name: 'Olivolja', amount: 12.5, unit: 'g' as const, preparation: 'tillsatt efter tillagning' },
        { name: 'Rödvin', amount: 175, unit: 'ml' as const },
      ],
    });
  const { result } = await renderHook(() => useNutritionAnalysis(params));
  await act(() => result.current.handleAnalyzePackaging(file, '', null));
  await waitFor(() => expect(result.current.foodReviewFoods).not.toBeNull());
  const corrected = [
    { name: 'Nötfärs', amount: 200, unit: 'g' as const, preparation: 'i gryta' },
    { name: 'Olivolja', amount: 12.5, unit: 'g' as const, preparation: 'tillsatt efter tillagning' },
    { name: 'Rödvin', amount: 175, unit: 'ml' as const },
  ];
  await act(() => result.current.setFoodReviewFoods(corrected));
  await act(() => result.current.setFoodReviewMealName('Min nötköttsgryta med potatismos'));
  await act(() => result.current.confirmFoods());
  await waitFor(() => expect(result.current.isAnalysisReviewModalVisible).toBe(true));
  expect(NutritionAnalyze).toHaveBeenLastCalledWith(expect.objectContaining({ confirmedFoods: corrected, mealName: 'Min nötköttsgryta med potatismos' }));
  expect(result.current.pendingAnalysisReview?.analyzedFoods).toEqual(corrected);
  expect(result.current.pendingAnalysisReview?.analysis?.analysisTier).toBe('trial');
  await act(() => result.current.handleReAnalyze());
  expect(result.current.foodReviewFoods).toEqual(corrected);
  expect(result.current.foodReviewMealName).toBe('Min nötköttsgryta med potatismos');
  expect(NutritionAnalyze).toHaveBeenCalledTimes(2);
});

test.each([undefined, [{ name: 'Lax', amount: 999, unit: 'g' as const }], [{ name: 'Lax', amount: 125, unit: 'ml' as const }]])(
  'rejects a backend response without matching analyzed weights: %j',
  async analyzedFoods => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    jest
      .mocked(NutritionAnalyze)
      .mockResolvedValueOnce({
        type: 'identification',
        mealName: 'Nötköttsgryta med potatismos',
        detectedFoods: [{ name: 'Lax', amount: 125, unit: 'g' as const }],
      })
      .mockResolvedValueOnce({ type: 'nutrition', analyzedFoods });
    const { result } = await renderHook(() => useNutritionAnalysis(params));
    await act(() => result.current.handleAnalyzePackaging(file, '', null));
    await waitFor(() => expect(result.current.foodReviewFoods).not.toBeNull());
    await act(() => result.current.confirmFoods());
    await waitFor(() => expect(result.current.analysisResult).toBe('journal:nutritionLogger.analysisIngredientsMismatch'));
    expect(result.current.pendingAnalysisReview?.analysis).toBeNull();
    expect(extractAndValidateNutritionAnalysis).not.toHaveBeenCalled();
    jest.restoreAllMocks();
  }
);

test('rejects a response that dropped the confirmed preparation', async () => {
  const errorLog = jest.spyOn(console, 'error').mockImplementation(() => {});
  jest
    .mocked(NutritionAnalyze)
    .mockResolvedValueOnce({
      type: 'identification',
      mealName: 'Gryta',
      detectedFoods: [{ name: 'Morot', amount: 60, unit: 'g' as const, preparation: 'i gryta' }],
    })
    .mockResolvedValueOnce({ type: 'nutrition', analyzedFoods: [{ name: 'Morot', amount: 60, unit: 'g' as const }] });
  const { result } = await renderHook(() => useNutritionAnalysis(params));
  await act(() => result.current.handleAnalyzePackaging(file, '', null));
  await waitFor(() => expect(result.current.foodReviewFoods).not.toBeNull());
  await act(() => result.current.confirmFoods());
  await waitFor(() => expect(result.current.analysisResult).toBe('journal:nutritionLogger.analysisIngredientsMismatch'));
  expect(extractAndValidateNutritionAnalysis).not.toHaveBeenCalled();
  errorLog.mockRestore();
});

test('does not request a trial analysis when all three attempts have been used', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  jest.mocked(reserveFreePhotoAnalysis).mockResolvedValueOnce(false);
  jest
    .mocked(NutritionAnalyze)
    .mockResolvedValueOnce({ type: 'identification', mealName: 'Lunch', detectedFoods: [{ name: 'Morot', amount: 100, unit: 'g' }] });
  const { result } = await renderHook(() => useNutritionAnalysis(params));
  await act(() => result.current.handleAnalyzePackaging(file, '', null));
  await waitFor(() => expect(result.current.foodReviewFoods).not.toBeNull());
  await act(() => result.current.confirmFoods());
  await waitFor(() => expect(result.current.analysisResult).toBe('journal:nutritionLogger.mealLogger.noAnalysesRemaining'));
  expect(NutritionAnalyze).toHaveBeenCalledTimes(1);
  expect(alert).toHaveBeenCalled();
  alert.mockRestore();
});

test('enriches a barcode serving directly, preserving label values and the chosen drink identity', async () => {
  const product = {
    barcode: '1234567890123',
    name: 'Testdryck',
    ingredientsText: 'Vatten, te',
    drinkType: 'tea' as const,
    nutrition: { caloriesPer100g: 0, proteinPer100g: 0, caffeineMgPer100g: 20, saltPer100g: 0.2 },
  };
  jest.mocked(NutritionAnalyze).mockResolvedValueOnce({
    type: 'nutrition',
    analysisTier: 'trial',
    nutritionDetails: { vitamins: { vitamin_c: 80 }, minerals: { calcium: 120 } },
    analyzedFoods: [{ name: product.name, amount: 250, unit: 'ml', preparation: null }],
    detectedDrinks: [{ type: 'tea', name: product.name, amountMl: 250, confidence: 'high' }],
  });
  jest.mocked(extractAndValidateNutritionAnalysis).mockReturnValue({
    analysis: {
      name: product.name,
      calories: 0,
      protein: 0,
      carbohydrates: 0,
      fat: 0,
      fiber: 0,
      caffeineMg: 50,
      sugarsGrams: 1,
      saltGrams: 0.6,
      vitaminsByType: { vitamin_c: 80 },
      mineralsByType: { calcium: 120 },
    },
    mealWeeklyTrackingSignals: {},
    evidence: { sources: [], inferred: [], confidence: 'medium' },
    aiResponseDescription: null,
    evidenceMessage: '',
  });
  const { result } = await renderHook(() => useNutritionAnalysis(params));
  const time = new Date('2026-10-20T12:00:00Z');
  await act(() => result.current.handleAnalyzeBarcodeProduct(product, 250, 'drink', time));
  await waitFor(() => expect(result.current.isAnalysisReviewModalVisible).toBe(true));
  expect(NutritionAnalyze).toHaveBeenCalledTimes(1);
  expect(NutritionAnalyze).toHaveBeenCalledWith(
    expect.objectContaining({
      stage: 'enrich',
      analysisTier: 'trial',
      barcodeProduct: expect.objectContaining({ amount: 250, unit: 'ml', knownNutritionPer100: { calories: 0, protein: 0, caffeineMg: 20, saltGrams: 0.2 } }),
    })
  );
  expect(result.current.pendingAnalysisReview?.barcodeContext).toEqual({ product, amount: 250, productType: 'drink' });
  expect(result.current.pendingAnalysisReview?.analysis).toMatchObject({ sugarsGrams: 1, saltGrams: 0.5 });
  expect(result.current.pendingAnalysisReview?.detectedDrinks).toEqual([]);
  expect(result.current.pendingAnalysisReview?.analysis?.aiEstimatedVitamins).toEqual(['vitamin_c']);
  expect(result.current.pendingAnalysisReview?.analysis?.aiEstimatedMinerals).toEqual(['calcium']);
  expect(result.current.mealTime).toEqual(time);
  expect(result.current.analyzingFoods).toEqual([{ name: product.name, amount: 250, unit: 'ml', preparation: null }]);
});

test('reviews a single catalog drink without requesting a second analysis', async () => {
  jest.mocked(NutritionAnalyze).mockResolvedValueOnce({
    type: 'identification',
    mealName: 'Kaffe',
    detectedFoods: [{ name: 'Kaffe', amount: 200, unit: 'ml' }],
    detectedDrinks: [{ type: 'coffee', name: 'Kaffe', confidence: 'high' }],
  });

  const { result } = await renderHook(() => useNutritionAnalysis(params));
  await act(() => result.current.handleAnalyzePackaging(file, '', null));

  await waitFor(() => expect(result.current.isAnalysisReviewModalVisible).toBe(true));
  expect(result.current.foodReviewFoods).toBeNull();
  expect(result.current.pendingAnalysisReview?.detectedDrinks?.[0]).toMatchObject({ type: 'coffee', amountMl: 200 });
  expect(result.current.pendingAnalysisReview?.analysis).toMatchObject({ name: 'Kaffe', caffeineMg: 90 });
  expect(NutritionAnalyze).toHaveBeenCalledTimes(1);
  expect(reserveFreePhotoAnalysis).not.toHaveBeenCalled();
});

test('reviews a catalog drink alongside food and adds its nutrition after analyzing only the food', async () => {
  const food = { name: 'Smörgås', amount: 120, unit: 'g' as const };
  const drink = { type: 'juice' as const, name: 'Apelsinjuice', amountMl: 200, confidence: 'high' as const };
  jest
    .mocked(NutritionAnalyze)
    .mockResolvedValueOnce({
      type: 'identification',
      mealName: 'Frukost',
      detectedFoods: [food, { name: drink.name, amount: drink.amountMl, unit: 'ml' }],
      detectedDrinks: [drink],
    })
    .mockResolvedValueOnce({ type: 'nutrition', analyzedFoods: [food], detectedDrinks: [drink] });
  jest.mocked(extractAndValidateNutritionAnalysis).mockReturnValue({
    analysis: { name: 'Frukost', calories: 300, protein: 10, carbohydrates: 40, fat: 10, fiber: 4 },
    mealWeeklyTrackingSignals: {},
    evidence: { sources: [], inferred: [], confidence: 'medium' },
    aiResponseDescription: '',
    evidenceMessage: '',
  });

  const { result } = await renderHook(() => useNutritionAnalysis(params));
  await act(() => result.current.handleAnalyzePackaging(file, '', null));
  await waitFor(() => expect(result.current.foodReviewFoods).toEqual([food]));
  expect(result.current.foodReviewDrinks).toEqual([{ ...drink, catalogMatched: true, confirmed: true }]);

  await act(() => result.current.confirmFoods());
  await waitFor(() => expect(result.current.isAnalysisReviewModalVisible).toBe(true));
  expect(NutritionAnalyze).toHaveBeenLastCalledWith(expect.objectContaining({ stage: 'analyze', confirmedFoods: [food] }));
  expect(result.current.pendingAnalysisReview?.detectedDrinks).toEqual([{ ...drink, catalogMatched: true, confirmed: true }]);
  expect(result.current.pendingAnalysisReview?.analysis).toMatchObject({ calories: 390, carbohydrates: 61 });
  await act(() => result.current.toggleReviewFavorite());
  expect(result.current.pendingAnalysisReview?.favorite).toBe(true);
  await act(() => result.current.toggleReviewFavorite());
  expect(result.current.pendingAnalysisReview?.favorite).toBe(false);
  await act(() => result.current.closeAnalysisReviewModal());
  expect(result.current.pendingAnalysisReview).toBeNull();
});

test('uses the catalog for matched broccoli and skips the second AI request', async () => {
  const broccoli = { name: 'Broccoli', amount: 100, unit: 'g' as const, catalogFoodKey: 'boiledBroccoli' as const };
  jest.mocked(NutritionAnalyze).mockResolvedValueOnce({
    type: 'identification',
    mealName: 'Broccoli',
    detectedFoods: [broccoli],
  });
  const { result } = await renderHook(() => useNutritionAnalysis(params));
  await act(() => result.current.handleAnalyzePackaging(file, '', null));
  await waitFor(() => expect(result.current.foodReviewFoods).toEqual([broccoli]));

  await act(() => result.current.confirmFoods());
  expect(result.current.pendingAnalysisReview?.analysis).toMatchObject({ calories: 35, protein: 2.4 });
  expect(NutritionAnalyze).toHaveBeenCalledTimes(1);
  expect(reserveFreePhotoAnalysis).not.toHaveBeenCalled();
});

test('sends only unmatched ingredients and adds matched broccoli once', async () => {
  const broccoli = { name: 'Broccoli', amount: 100, unit: 'g' as const, catalogFoodKey: 'boiledBroccoli' as const };
  const sauce = { name: 'Sås', amount: 50, unit: 'g' as const };
  jest
    .mocked(NutritionAnalyze)
    .mockResolvedValueOnce({ type: 'identification', mealName: 'Broccoli med sås', detectedFoods: [broccoli, sauce] })
    .mockResolvedValueOnce({ type: 'nutrition', analyzedFoods: [sauce] });
  jest.mocked(extractAndValidateNutritionAnalysis).mockReturnValue({
    analysis: { name: 'Broccoli med sås', calories: 100, protein: 2, carbohydrates: 10, fat: 6, fiber: 0, vitaminLikeByType: { coq10: 0.25 } },
    mealWeeklyTrackingSignals: {},
    evidence: { sources: [], inferred: [], confidence: 'medium' },
    aiResponseDescription: '',
    evidenceMessage: '',
  });
  const { result } = await renderHook(() => useNutritionAnalysis(params));
  await act(() => result.current.handleAnalyzePackaging(file, '', null));
  await waitFor(() => expect(result.current.foodReviewFoods).toEqual([broccoli, sauce]));

  await act(() => result.current.confirmFoods());
  await waitFor(() => expect(result.current.pendingAnalysisReview?.analysis?.calories).toBe(135));
  expect(result.current.pendingAnalysisReview?.analysis?.vitaminLikeByType?.coq10).toBeCloseTo(0.25 + 100 / 150);
  expect(NutritionAnalyze).toHaveBeenLastCalledWith(expect.objectContaining({ stage: 'analyze', confirmedFoods: [sauce] }));
  expect(result.current.pendingAnalysisReview?.analyzedFoods).toEqual([broccoli, sauce]);
});

test('matches an exact catalog name and preparation even at medium identification confidence', async () => {
  const food = { name: 'Röd paprika', amount: 100, unit: 'g' as const, cookingMethod: 'raw' as const, identificationConfidence: 'medium' as const };
  jest.mocked(NutritionAnalyze).mockResolvedValueOnce({
    type: 'identification',
    mealName: 'Paprika',
    detectedFoods: [food],
  });
  const { result } = await renderHook(() => useNutritionAnalysis(params));
  await act(() => result.current.handleAnalyzePackaging(file, '', null));
  await waitFor(() =>
    expect(result.current.foodReviewFoods).toEqual([
      { ...food, catalogFoodKey: 'redBellPepper', preparation: 'journal:nutritionLogger.foodIdentification.cookingMethods.raw' },
    ])
  );
});

test('rechecks only missing copy targets using saved ingredients without a photo', async () => {
  const foods = [{ name: 'Päron', amount: 75, unit: 'g' as const }];
  const analysis = { name: 'Päron', calories: 43, protein: 0.3, carbohydrates: 11, fat: 0.1, fiber: 2 };
  const target = { key: 'pectin_rich_fruit_grams', unit: 'count' as const, aiInstruction: 'Count fruit grams' };
  const otherTarget = { key: 'other', unit: 'count' as const };
  jest.mocked(NutritionAnalyze).mockResolvedValueOnce({ type: 'nutrition', analyzedFoods: foods });
  jest.mocked(extractAndValidateNutritionAnalysis).mockReturnValue({
    analysis: { ...analysis, calories: 99 },
    mealWeeklyTrackingSignals: { pectin_rich_fruit_grams: 75, other: 99 },
    evidence: { sources: [], inferred: [], confidence: 'medium' },
    aiResponseDescription: '',
    evidenceMessage: '',
  });

  const { result } = await renderHook(() =>
    useNutritionAnalysis({
      ...params,
      trackingTargets: [target, otherTarget],
    })
  );
  await act(() => result.current.handleAnalyzeCopiedMeal(foods, analysis, { other: 1 }, new Set([target.key])));
  await waitFor(() => expect(result.current.isAnalysisReviewModalVisible).toBe(true));
  expect(NutritionAnalyze).toHaveBeenCalledWith(
    expect.objectContaining({
      stage: 'analyze',
      confirmedFoods: foods,
      trackingTargets: [target],
    })
  );
  expect(result.current.pendingAnalysisReview?.analysis).toEqual(analysis);
  expect(result.current.pendingAnalysisReview?.weeklyTrackingSignals).toEqual({ other: 1, pectin_rich_fruit_grams: 75 });
});
