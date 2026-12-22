import * as ImagePicker from 'expo-image-picker';
import type { TFunction } from 'i18next';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import { PREMIUM } from '@/constants/Premium';
import { DRINK_TYPES, getDrinkNutritionData } from '@/locales/drinkCatalog';
import { type DetectedDrink, type NutritionAnalysisResponse, NutritionAnalyze } from '@/services/gptServices';
import { refundFreePhotoAnalysis, reserveFreePhotoAnalysis } from '@/services/nutrition/photoAnalysisQuota';
import type { BarcodeProduct, BarcodeProductType } from '@/services/openFoodFacts';
import type { NutritionData } from '@/src/context/storage/nutrition/nutritionTypes';
import type { BarcodeAnalysisContext } from '@/types/nutrition/barcodeAnalysis';
import { FOOD_NUTRIENT_PROFILES } from '@/types/nutrition/foodProfiles';
import type { IdentifiedFood, PendingAnalysisReview, ReviewDrink, SelectedImageFile } from '@/types/nutrition/nutritionAnalysis';
import { addCatalogDrinkNutrition, addNutritionServings } from '@/utils/addCatalogDrinkNutrition';
import { extractAndValidateNutritionAnalysis, mergeWeeklyTrackingSignal, type WeeklyTrackingSignals } from '@/utils/analyzeNutrition';
import { buildBarcodeEnrichmentInput, getAiEstimatedBarcodeMicronutrients, getAiEstimatedBarcodeNutrients } from '@/utils/barcodeAnalysis';
import { toDateKey } from '@/utils/dateUtils';
import { findCatalogFoodKey, getFoodProduct } from '@/utils/foodProduct';
import { scaleBarcodeLabelNutrition, scaleNutritionComposition } from '@/utils/nutritionComposition';

interface NutritionAnalysisTrackingTarget {
  key: string;
  unit: 'items' | 'count';
  amount?: number;
  aiInstruction?: string;
}

interface UseNutritionAnalysisParams {
  selectedDate: string;
  trackingPrompt: string;
  trackingTargets: NutritionAnalysisTrackingTarget[];
  activeTrackingKeys: Set<string>;
  clearSelectedNutrition: () => void;
  presentAnalysisSheet: () => void;
  dismissAnalysisSheet: () => void;
}

const getMatchedFood = (food: IdentifiedFood) =>
  food.unit === 'g' && food.catalogFoodKey && Object.hasOwn(FOOD_NUTRIENT_PROFILES, food.catalogFoodKey)
    ? getFoodProduct(food.catalogFoodKey, food.name.trim())
    : undefined;

const emptyReview = (overrides: Partial<PendingAnalysisReview> = {}): PendingAnalysisReview => ({
  analysis: null,
  weeklyTrackingSignals: {} as WeeklyTrackingSignals,
  detectedDrinks: [],
  evidence: null,
  aiDescription: null,
  evidenceMessage: null,
  statusMessage: null,
  ...overrides,
});

const requestNutritionAnalysis = (
  options: Parameters<typeof NutritionAnalyze>[0],
  trackingTargets: NutritionAnalysisTrackingTarget[],
  reservedAnalysis: boolean,
  barcodeContext?: BarcodeAnalysisContext
) => {
  const mealStage = options.confirmedFoods ? 'analyze' : 'identify';
  const nonPremiumTier = reservedAnalysis ? 'trial' : 'free';
  return NutritionAnalyze({
    ...options,
    stage: barcodeContext ? 'enrich' : mealStage,
    barcodeProduct: barcodeContext ? buildBarcodeEnrichmentInput(barcodeContext) : undefined,
    analysisTier: PREMIUM ? 'premium' : nonPremiumTier,
    trackingTargets: trackingTargets.filter(target => PREMIUM || reservedAnalysis || !target.aiInstruction?.trim()),
  });
};

function validateIdentification(
  data: NutritionAnalysisResponse
): asserts data is NutritionAnalysisResponse & { mealName: string; detectedFoods: IdentifiedFood[] } {
  if (
    data?.type !== 'identification' ||
    typeof data.mealName !== 'string' ||
    (data.detectedFoods?.length && !data.mealName.trim()) ||
    !Array.isArray(data.detectedFoods) ||
    !data.detectedFoods.every(
      food =>
        food &&
        typeof food.name === 'string' &&
        food.name.trim() &&
        Number.isFinite(food.amount) &&
        food.amount > 0 &&
        (food.unit === 'g' || food.unit === 'ml') &&
        (food.preparation == null || (typeof food.preparation === 'string' && food.preparation.length <= 200))
    )
  ) {
    throw new Error(data?.message || 'Invalid food identification response');
  }
}

function prepareIdentifiedFood(food: IdentifiedFood, t: TFunction): IdentifiedFood {
  const catalogFoodKey =
    food.unit === 'g' && food.cookingMethod && food.identificationConfidence !== 'low'
      ? (food.catalogFoodKey ?? findCatalogFoodKey(food.name, food.cookingMethod, food.cooledAfterCooking === true))
      : food.catalogFoodKey;
  const preparation = food.cookingMethod
    ? [
        t(`journal:nutritionLogger.foodIdentification.cookingMethods.${food.cookingMethod}`),
        food.cooledAfterCooking ? t('journal:nutritionLogger.foodIdentification.cooledAfterCooking') : null,
      ]
        .filter(Boolean)
        .join(', ')
    : food.preparation;
  return {
    ...food,
    ...(catalogFoodKey && { catalogFoodKey }),
    ...(preparation !== undefined && { preparation }),
  };
}

function prepareIdentificationReview(data: NutritionAnalysisResponse & { detectedFoods: IdentifiedFood[] }, t: TFunction) {
  const detectedDrinks = Array.isArray(data.detectedDrinks) ? data.detectedDrinks : [];
  const catalogDrinks = detectedDrinks.filter(
    drink =>
      drink &&
      drink.type !== 'drink' &&
      DRINK_TYPES.includes(drink.type) &&
      typeof drink.name === 'string' &&
      drink.name.trim() &&
      (drink.milkAmountMl == null || (Number.isFinite(drink.milkAmountMl) && drink.milkAmountMl >= 0))
  );
  const normalize = (name: string) => name.trim().toLowerCase();
  const foods: IdentifiedFood[] = [];
  const drinks: ReviewDrink[] = [];
  const addDrink = (drink: DetectedDrink) => drinks.push({ ...drink, catalogMatched: true, confirmed: true });
  for (const food of data.detectedFoods) {
    if (food.unit === 'ml') {
      const name = normalize(food.name);
      const detected = catalogDrinks.find(drink => normalize(drink.name) === name);
      const type = detected?.type ?? DRINK_TYPES.find(candidate => candidate !== 'drink' && normalize(t(`journal:nutritionLogger.drinkTypes.${candidate}`)) === name);
      if (type) {
        addDrink({ ...detected, type, name: food.name.trim(), amountMl: food.amount, confidence: detected?.confidence ?? 'high' });
        continue;
      }
    }
    foods.push(prepareIdentifiedFood(food, t));
  }
  for (const drink of catalogDrinks) {
    if (drink.amountMl && Number.isFinite(drink.amountMl) && drink.amountMl > 0 && !drinks.some(item => normalize(item.name) === normalize(drink.name))) {
      addDrink(drink);
    }
  }
  return { foods, drinks, detectedDrinkCount: detectedDrinks.length };
}

export const useNutritionAnalysis = ({
  selectedDate,
  trackingPrompt,
  trackingTargets,
  activeTrackingKeys,
  clearSelectedNutrition,
  presentAnalysisSheet,
  dismissAnalysisSheet,
}: UseNutritionAnalysisParams) => {
  const { t, i18n } = useTranslation();
  const [foodReviewMealName, setFoodReviewMealName] = useState('');
  const [foodReviewDrinks, setFoodReviewDrinks] = useState<ReviewDrink[]>([]);
  const [foodReviewFoods, setFoodReviewFoods] = useState<IdentifiedFood[] | null>(null);
  const [analyzingCatalogFoods, setAnalyzingCatalogFoods] = useState<IdentifiedFood[]>([]);
  const [analyzingFoods, setAnalyzingFoods] = useState<IdentifiedFood[] | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<string | null>(null);
  const [isAnalysisReviewModalVisible, setIsAnalysisReviewModalVisible] = useState(false);
  const [pendingAnalysisReview, setPendingAnalysisReview] = useState<PendingAnalysisReview | null>(null);
  const [isPackagingModalVisible, setIsPackagingModalVisible] = useState(false);
  const [packagingMealImage, setPackagingMealImage] = useState<SelectedImageFile | null>(null);
  const [mealTime, setMealTime] = useState<Date>(() => new Date());
  const lastAnalyzedFilesRef = useRef<{
    mealFile: SelectedImageFile | null;
    barcodeContext?: BarcodeAnalysisContext;
    mealDescription: string;
    ingredientFile: SelectedImageFile | null;
    reviewDrinks?: ReviewDrink[];
    copiedMeal?: { analysis: NutritionData; signals: WeeklyTrackingSignals; targetKeys: ReadonlySet<string>; updateMealId?: string };
    confirmedFoods?: IdentifiedFood[];
    confirmedMealName?: string;
  } | null>(null);

  const closeAnalysisReviewModal = useCallback(() => {
    setIsAnalysisReviewModalVisible(false);
    setPendingAnalysisReview(null);
  }, []);

  const toggleFoodReviewDrink = useCallback((index: number) => {
    setFoodReviewDrinks(drinks => drinks.map((drink, i) => (i === index ? { ...drink, confirmed: !drink.confirmed } : drink)));
  }, []);

  const showCatalogDrinkReview = useCallback(
    (mealName: string, drinks: ReviewDrink[]) => {
      const [first, ...rest] = drinks;
      const statusMessage = t('journal:nutritionLogger.analysisReadyToSave');
      const firstServing = getDrinkNutritionData(first.type, first.name, first.amountMl, first.milkAmountMl);
      setAnalysisResult(statusMessage);
      setPendingAnalysisReview(
        emptyReview({
          catalogDrinkOnly: true,
          detectedDrinks: drinks,
          analysis: { ...addCatalogDrinkNutrition(firstServing, rest), analysisCompleted: true, name: mealName || first.name },
          statusMessage,
        })
      );
      setPackagingMealImage(null);
      setIsAnalysisReviewModalVisible(true);
    },
    [t]
  );

  const toggleReviewFavorite = useCallback(() => {
    setPendingAnalysisReview(current => current ? { ...current, favorite: !current.favorite } : current);
  }, []);

  const handleToggleDrinkConfirmation = useCallback((index: number) => {
    setPendingAnalysisReview(current => {
      if (!current) return current;
      return {
        ...current,
        detectedDrinks: (current.detectedDrinks ?? []).map((drink, drinkIndex) =>
          drinkIndex === index
            ? {
                ...drink,
                confirmed: !drink.confirmed,
              }
            : drink
        ),
      };
    });
  }, []);

  const handleNutritionError = useCallback(
    (data: NutritionAnalysisResponse, barcodeContext?: BarcodeAnalysisContext) => {
      const backendMessage = data.message || data.content || t('journal:dayEdit.analysisFailed') || '❌ Misslyckades med att analysera bilden.';
      let rawDetails: string | null = null;
      if (typeof data.raw === 'string') {
        rawDetails = data.raw;
      } else if (data.raw) {
        rawDetails = JSON.stringify(data.raw);
      }
      const statusMessage = `❌ ${backendMessage}`;
      setAnalysisResult(statusMessage);
      setPendingAnalysisReview(
        emptyReview({
          barcodeContext,
          aiDescription: typeof data.content === 'string' ? data.content : null,
          evidenceMessage: rawDetails ? `Backend details: ${rawDetails}` : null,
          statusMessage,
        })
      );
      setIsAnalysisReviewModalVisible(true);
    },
    [t]
  );

  const showIdentifiedFoods = useCallback(
    (data: NutritionAnalysisResponse) => {
      validateIdentification(data);
      const { foods, drinks, detectedDrinkCount } = prepareIdentificationReview(data, t);

      dismissAnalysisSheet();
      if (!foods.length && drinks.length === 1 && detectedDrinkCount <= 1) {
        showCatalogDrinkReview(data.mealName, drinks);
        return;
      }
      setFoodReviewMealName(data.mealName);
      setFoodReviewDrinks(drinks);
      setFoodReviewFoods(foods);
    },
    [dismissAnalysisSheet, showCatalogDrinkReview, t]
  );

  const getCatalogFoodTotals = useCallback(
    (foods: IdentifiedFood[], signals: WeeklyTrackingSignals) => {
      return foods.flatMap(food => {
        const product = getMatchedFood(food);
        if (!product?.composition) return [];
        if (product.plantName && activeTrackingKeys.has('unique_plants')) {
          mergeWeeklyTrackingSignal(signals, 'unique_plants', [{ en: product.plantName, local: product.name }]);
        }
        if (product.vegetableColor && activeTrackingKeys.has('vegetable_colors')) {
          mergeWeeklyTrackingSignal(signals, 'vegetable_colors', [
            {
              en: product.vegetableColor,
              local: t(`journal:nutritionLogger.plantColorLabels.${product.vegetableColor}`),
            },
          ]);
        }
        for (const [key, count] of Object.entries(product.catalogTrackingCounts ?? {})) {
          if (activeTrackingKeys.has(key)) mergeWeeklyTrackingSignal(signals, key, count);
        }
        for (const key of product.catalogTrackingGrams ?? []) {
          if (activeTrackingKeys.has(key)) mergeWeeklyTrackingSignal(signals, key, food.amount);
        }
        return [{ ...scaleNutritionComposition(product.composition, food.amount / 100), name: product.name }];
      });
    },
    [activeTrackingKeys, t]
  );

  const showAnalyzedNutrition = useCallback(
    (data: NutritionAnalysisResponse, confirmedFoods: IdentifiedFood[], barcodeContext?: BarcodeAnalysisContext) => {
      const analyzedFoods = data.analyzedFoods;
      if (
        !Array.isArray(analyzedFoods) ||
        analyzedFoods.length !== confirmedFoods.length ||
        !analyzedFoods.every(
          (food, index) =>
            food?.name === confirmedFoods[index].name.trim() &&
            food.amount === confirmedFoods[index].amount &&
            food.unit === confirmedFoods[index].unit &&
            (food.preparation?.trim() || null) === (confirmedFoods[index].preparation?.trim() || null)
        )
      ) {
        throw new Error(t('journal:nutritionLogger.analysisIngredientsMismatch'));
      }
      const result = extractAndValidateNutritionAnalysis({
        data,
        t,
        activeTrackingKeys,
        setAnalysisResult,
        setPendingAnalysisReview,
        setIsAnalysisReviewModalVisible,
        setSelectedNutrition: value => {
          if (!value) clearSelectedNutrition();
        },
      });
      if (!result) return false;
      const copiedMeal = barcodeContext ? undefined : lastAnalyzedFilesRef.current?.copiedMeal;
      if (copiedMeal) {
        const signals = { ...copiedMeal.signals };
        for (const key of copiedMeal.targetKeys) {
          signals[key] = result.mealWeeklyTrackingSignals[key] ?? 0;
        }
        const statusMessage = t('journal:nutritionLogger.analysisReadyToSave');
        setPendingAnalysisReview(
          emptyReview({
            analysis: copiedMeal.analysis,
            updateMealId: copiedMeal.updateMealId,
            analyzedFoods: confirmedFoods,
            weeklyTrackingSignals: signals,
            statusMessage,
          })
        );
        setAnalysisResult(statusMessage);
        dismissAnalysisSheet();
        setTimeout(() => setIsAnalysisReviewModalVisible(true), 250);
        return true;
      }

      const reviewedDrinks = barcodeContext ? [] : (lastAnalyzedFilesRef.current?.reviewDrinks ?? []);
      const catalogDrinks = reviewedDrinks.filter(drink => drink.confirmed);
      const analyzedDrinks = barcodeContext || (reviewedDrinks.length && !confirmedFoods.some(food => food.unit === 'ml')) ? [] : (data.detectedDrinks ?? []);
      const reviewedFoods = barcodeContext ? confirmedFoods : (lastAnalyzedFilesRef.current?.confirmedFoods ?? confirmedFoods);
      const weeklyTrackingSignals = { ...result.mealWeeklyTrackingSignals };
      const catalogFoodTotals = getCatalogFoodTotals(barcodeContext ? [] : reviewedFoods, weeklyTrackingSignals);
      const analysis = addCatalogDrinkNutrition(addNutritionServings(result.analysis, catalogFoodTotals), catalogDrinks);
      setPendingAnalysisReview({
        barcodeContext,
        analyzedFoods: reviewedFoods.map(food => ({ ...food })),
        analysis: {
          ...analysis,
          glycemicIndex: barcodeContext
            ? (buildBarcodeEnrichmentInput(barcodeContext).knownNutritionPer100.glycemicIndex ?? result.analysis.glycemicIndex)
            : analysis.glycemicIndex,
          aiEstimatedNutrients: result.analysis.glycemicIndex === undefined ? undefined : ['glycemicIndex'],
          analysisTier: data.analysisTier ?? (PREMIUM ? 'premium' : 'trial'),
          ...(barcodeContext && {
            ...scaleBarcodeLabelNutrition(barcodeContext.product.nutrition, barcodeContext.amount / 100),
            aiEstimatedNutrients: getAiEstimatedBarcodeNutrients(barcodeContext, result.analysis),
            ...getAiEstimatedBarcodeMicronutrients(barcodeContext, data.nutritionDetails),
          }),
        },
        weeklyTrackingSignals,
        detectedDrinks: [...catalogDrinks, ...analyzedDrinks.map(drink => ({ ...drink, confirmed: false }))],
        evidence: result.evidence,
        aiDescription: result.aiResponseDescription,
        evidenceMessage: result.evidenceMessage,
        statusMessage: t('journal:nutritionLogger.analysisReadyToSave'),
      });
      setAnalysisResult(t('journal:nutritionLogger.analysisReadyToSave'));
      dismissAnalysisSheet();
      setTimeout(() => {
        setPackagingMealImage(null);
        setIsAnalysisReviewModalVisible(true);
      }, 250);
      return true;
    },
    [activeTrackingKeys, clearSelectedNutrition, dismissAnalysisSheet, getCatalogFoodTotals, t]
  );

  const showAnalysisFailure = useCallback(
    (err: unknown, barcodeContext?: BarcodeAnalysisContext) => {
      console.error('Error analyzing image:', err);
      const errMsg = err instanceof Error ? err.message : '';
      const failureMessage =
        errMsg === t('journal:nutritionLogger.analysisIngredientsMismatch')
          ? errMsg
          : (t('journal:dayEdit.analysisFailed') ?? '❌ Misslyckades med att analysera bilden.');
      const statusMessage = errMsg.toLowerCase().includes('socket hang up')
        ? '❌ Backend tappade anslutning till AI (socket hang up). Prova igen med en mindre bild.'
        : failureMessage;
      setAnalysisResult(statusMessage);
      setPendingAnalysisReview(emptyReview({ statusMessage, barcodeContext }));
      setIsAnalysisReviewModalVisible(true);
      clearSelectedNutrition();
    },
    [clearSelectedNutrition, t]
  );

  const handleAnalysisResponse = useCallback(
    (data: NutritionAnalysisResponse, confirmedFoods?: IdentifiedFood[], barcodeContext?: BarcodeAnalysisContext) => {
      if (!confirmedFoods) {
        showIdentifiedFoods(data);
        return false;
      }
      if (data?.type === 'error') {
        handleNutritionError(data, barcodeContext);
        return false;
      }
      return showAnalyzedNutrition(data, confirmedFoods, barcodeContext);
    },
    [handleNutritionError, showAnalyzedNutrition, showIdentifiedFoods]
  );

  const prepareAnalysis = useCallback(
    (confirmedFoods?: IdentifiedFood[], barcodeContext?: BarcodeAnalysisContext) => {
      setAnalyzingCatalogFoods(
        confirmedFoods && !barcodeContext && !lastAnalyzedFilesRef.current?.copiedMeal
          ? (lastAnalyzedFilesRef.current?.confirmedFoods ?? []).filter(getMatchedFood)
          : []
      );
      setAnalyzingFoods(confirmedFoods ? confirmedFoods.map(food => ({ ...food })) : null);
      setIsAnalyzing(true);
      setAnalysisResult(null);
      setPendingAnalysisReview(null);
      setIsAnalysisReviewModalVisible(false);
      clearSelectedNutrition();
    },
    [clearSelectedNutrition]
  );

  const runNutritionImageAnalysis = useCallback(
    async (
      mealFile: SelectedImageFile | null,
      mealDescription?: string,
      ingredientFile?: SelectedImageFile | null,
      confirmedFoods?: IdentifiedFood[],
      confirmedMealName?: string,
      barcodeContext?: BarcodeAnalysisContext
    ) => {
      const todayKey = toDateKey(new Date());
      if (selectedDate > todayKey) {
        setAnalysisResult(t('journal:nutritionLogger.futureDateLocked'));
        clearSelectedNutrition();
        return;
      }
      const activeLanguage = (i18n.resolvedLanguage ?? i18n.language ?? 'en').toLowerCase();
      const locale: 'sv' | 'en' = activeLanguage.startsWith('sv') ? 'sv' : 'en';
      prepareAnalysis(confirmedFoods, barcodeContext);
      const needsReservation = !!confirmedFoods && !PREMIUM;
      let reservedAnalysis = false;
      let successfulAnalysis = false;
      try {
        if (needsReservation) reservedAnalysis = await reserveFreePhotoAnalysis();
        if (needsReservation && !reservedAnalysis) {
          setAnalysisResult(t('journal:nutritionLogger.mealLogger.noAnalysesRemaining'));
          Alert.alert(t('common:premium.title'), t('journal:nutritionLogger.mealLogger.noAnalysesRemaining'));
          return;
        }
        const copiedMeal = barcodeContext ? undefined : lastAnalyzedFilesRef.current?.copiedMeal;
        const requestSettings = copiedMeal
          ? { targets: trackingTargets.filter(target => copiedMeal.targetKeys.has(target.key)), prompt: undefined }
          : { targets: trackingTargets, prompt: trackingPrompt };
        const data = await requestNutritionAnalysis(
          {
            confirmedFoods,
            mealName: confirmedMealName,
            ...(!confirmedFoods && {
              uri: mealFile?.uri,
              name: mealFile?.name,
              type: mealFile?.type,
              mealDescription,
              ingredientListUri: ingredientFile?.uri,
              ingredientListName: ingredientFile?.name,
              ingredientListType: ingredientFile?.type,
            }),
            locale,
            prompt: requestSettings.prompt,
          },
          requestSettings.targets,
          reservedAnalysis,
          barcodeContext
        );
        successfulAnalysis = handleAnalysisResponse(data, confirmedFoods, barcodeContext);
      } catch (err) {
        showAnalysisFailure(err, barcodeContext);
      } finally {
        if (confirmedFoods && !successfulAnalysis) dismissAnalysisSheet();
        if (reservedAnalysis && !successfulAnalysis) await refundFreePhotoAnalysis().catch(console.error);
        setIsAnalyzing(false);
      }
    },
    [
      clearSelectedNutrition,
      dismissAnalysisSheet,
      handleAnalysisResponse,
      i18n.language,
      i18n.resolvedLanguage,
      prepareAnalysis,
      selectedDate,
      showAnalysisFailure,
      t,
      trackingPrompt,
      trackingTargets,
    ]
  );

  const handleImageSelected = useCallback(
    (file: SelectedImageFile) => {
      if (selectedDate > toDateKey(new Date())) {
        setAnalysisResult(t('journal:nutritionLogger.futureDateLocked'));
        return;
      }
      setMealTime(new Date());
      setPackagingMealImage(file);
      setIsPackagingModalVisible(true);
    },
    [selectedDate, t]
  );

  const handleAnalyzePackaging = useCallback(
    (mealFile: SelectedImageFile, mealDescription: string, ingredientFile: SelectedImageFile | null) => {
      lastAnalyzedFilesRef.current = {
        mealFile,
        mealDescription,
        ingredientFile,
      };
      setIsPackagingModalVisible(false);
      setPackagingMealImage(mealFile);
      requestAnimationFrame(presentAnalysisSheet);
      runNutritionImageAnalysis(mealFile, mealDescription || undefined, ingredientFile).catch(console.error);
    },
    [presentAnalysisSheet, runNutritionImageAnalysis]
  );

  const handleAnalyzeBarcodeProduct = useCallback(
    (product: BarcodeProduct, amount: number, productType: BarcodeProductType, time = new Date()) => {
      if (!product.barcode || !Number.isFinite(amount) || amount <= 0) return;
      const barcodeContext = { product, amount, productType };
      const foods: IdentifiedFood[] = [{ name: product.name, amount, unit: productType === 'drink' ? 'ml' : 'g', preparation: null }];
      lastAnalyzedFilesRef.current = {
        mealFile: null,
        mealDescription: '',
        ingredientFile: null,
        barcodeContext,
        confirmedFoods: foods,
        confirmedMealName: product.name,
      };
      setMealTime(time);
      setPackagingMealImage(null);
      requestAnimationFrame(presentAnalysisSheet);
      runNutritionImageAnalysis(null, undefined, null, foods, product.name, barcodeContext).catch(console.error);
    },
    [presentAnalysisSheet, runNutritionImageAnalysis]
  );

  const handleClosePackagingModal = useCallback(() => {
    setIsPackagingModalVisible(false);
    setPackagingMealImage(null);
  }, []);

  const handlePickNutritionImage = useCallback(
    async (fromCamera: boolean) => {
      const permission = fromCamera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
      const granted = permission.granted ?? permission.status === 'granted';
      if (!granted) {
        Alert.alert(t('permissions.title'), t('permissions.message'));
        return;
      }

      const result = fromCamera
        ? await ImagePicker.launchCameraAsync({ base64: false, quality: 0.45 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, base64: false, quality: 0.45 });
      if (result.canceled || !result.assets?.length) return;

      const image = result.assets[0];
      const uri = image.uri;
      handleImageSelected({
        uri,
        name: image.fileName ?? uri.split('/').pop() ?? `photo_${Date.now()}.jpg`,
        type: image.mimeType?.trim() || 'image/jpeg',
      });
    },
    [handleImageSelected, t]
  );

  const handleAnalyzePhoto = useCallback(() => {
    Alert.alert(t('journal:imagePicker.title'), undefined, [
      { text: t('journal:imagePicker.takePhoto'), onPress: () => handlePickNutritionImage(true).catch(console.error) },
      { text: t('journal:imagePicker.chooseFromLibrary'), onPress: () => handlePickNutritionImage(false).catch(console.error) },
      { text: t('general.cancel'), style: 'cancel' },
    ]);
  }, [handlePickNutritionImage, t]);

  const handleAnalyzeCopiedMeal = useCallback(
    (foods: IdentifiedFood[], analysis: NutritionData, signals: WeeklyTrackingSignals, targetKeys: ReadonlySet<string>, updateMealId?: string) => {
      lastAnalyzedFilesRef.current = {
        mealFile: null,
        mealDescription: '',
        ingredientFile: null,
        confirmedFoods: foods,
        confirmedMealName: analysis.name,
        copiedMeal: { analysis, signals, targetKeys, updateMealId },
      };
      setMealTime(new Date());
      setPackagingMealImage(null);
      requestAnimationFrame(presentAnalysisSheet);
      runNutritionImageAnalysis(null, undefined, null, foods, analysis.name).catch(console.error);
    },
    [presentAnalysisSheet, runNutritionImageAnalysis]
  );

  const handleReAnalyze = useCallback(() => {
    const last = lastAnalyzedFilesRef.current;
    if (!last) return;
    closeAnalysisReviewModal();
    if (last.barcodeContext) {
      requestAnimationFrame(presentAnalysisSheet);
      runNutritionImageAnalysis(null, undefined, null, last.confirmedFoods, last.confirmedMealName, last.barcodeContext).catch(console.error);
      return;
    }
    if (last.copiedMeal && last.confirmedFoods) {
      handleAnalyzeCopiedMeal(last.confirmedFoods, last.copiedMeal.analysis, last.copiedMeal.signals, last.copiedMeal.targetKeys, last.copiedMeal.updateMealId);
      return;
    }
    if (last.confirmedFoods) {
      setFoodReviewMealName(last.confirmedMealName ?? '');
      setFoodReviewDrinks(last.reviewDrinks ?? []);
      setFoodReviewFoods(last.confirmedFoods.map(food => ({ ...food })));
      return;
    }
    setFoodReviewFoods(null);
    runNutritionImageAnalysis(last.mealFile, last.mealDescription || undefined, last.ingredientFile).catch(console.error);
  }, [closeAnalysisReviewModal, handleAnalyzeCopiedMeal, presentAnalysisSheet, runNutritionImageAnalysis]);

  const confirmFoods = useCallback(() => {
    const last = lastAnalyzedFilesRef.current;
    const foods = foodReviewFoods ?? [];
    const drinks = foodReviewDrinks.filter(drink => drink.confirmed);
    if (
      !last ||
      (!foods.length && !drinks.length) ||
      isAnalyzing ||
      foods.some(food => !food.name.trim() || !Number.isFinite(food.amount) || food.amount <= 0 || (food.unit !== 'g' && food.unit !== 'ml'))
    )
      return;
    if (!foodReviewMealName.trim()) return;
    last.confirmedMealName = foodReviewMealName.trim();
    last.confirmedFoods = foods;
    last.reviewDrinks = foodReviewDrinks;
    setFoodReviewFoods(null);
    if (!foods.length) {
      showCatalogDrinkReview(last.confirmedMealName, drinks);
      return;
    }
    const foodsForAi = foods.filter(food => !getMatchedFood(food));
    if (!foodsForAi.length) {
      const weeklyTrackingSignals: WeeklyTrackingSignals = {};
      const servings = getCatalogFoodTotals(foods, weeklyTrackingSignals);
      const statusMessage = t('journal:nutritionLogger.analysisReadyToSave');
      const analysis = addCatalogDrinkNutrition(
        addNutritionServings(
          {
            name: last.confirmedMealName,
            calories: 0,
            protein: 0,
            carbohydrates: 0,
            fat: 0,
            fiber: 0,
          },
          servings
        ),
        drinks
      );
      setAnalysisResult(statusMessage);
      setPendingAnalysisReview(
        emptyReview({
          analysis: { ...analysis, analysisCompleted: true },
          analyzedFoods: foods,
          detectedDrinks: drinks,
          weeklyTrackingSignals,
          statusMessage,
        })
      );
      setPackagingMealImage(null);
      setIsAnalysisReviewModalVisible(true);
      return;
    }
    requestAnimationFrame(presentAnalysisSheet);
    runNutritionImageAnalysis(last.mealFile, last.mealDescription || undefined, last.ingredientFile, foodsForAi, last.confirmedMealName).catch(console.error);
  }, [
    foodReviewDrinks,
    foodReviewFoods,
    foodReviewMealName,
    getCatalogFoodTotals,
    isAnalyzing,
    presentAnalysisSheet,
    runNutritionImageAnalysis,
    showCatalogDrinkReview,
    t,
  ]);

  useEffect(() => {
    setFoodReviewFoods(null);
    setFoodReviewMealName('');
    setFoodReviewDrinks([]);
    setIsPackagingModalVisible(false);
    setPackagingMealImage(null);
  }, [selectedDate]);

  return {
    foodReviewMealName,
    setFoodReviewMealName,
    analyzingFoods,
    analyzingCatalogFoods,
    foodReviewFoods,
    foodReviewDrinks,
    toggleFoodReviewDrink,
    setFoodReviewFoods,
    confirmFoods,
    isAnalyzing,
    analysisResult,
    setAnalysisResult,
    isAnalysisReviewModalVisible,
    pendingAnalysisReview,
    mealTime,
    setMealTime,
    isPackagingModalVisible,
    packagingMealImage,
    canReAnalyze: Boolean(lastAnalyzedFilesRef.current),
    closeAnalysisReviewModal,
    toggleReviewFavorite,
    handleToggleDrinkConfirmation,
    handleReAnalyze,
    handleAnalyzeCopiedMeal,
    handleImageSelected,
    handleAnalyzePackaging,
    handleClosePackagingModal,
    handleAnalyzePhoto,
    handleAnalyzeBarcodeProduct,
  };
};
