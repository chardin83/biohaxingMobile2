import { BottomSheetModal } from '@gorhom/bottom-sheet';
import * as Haptics from 'expo-haptics';
import { useTheme } from 'expo-router/react-navigation';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';

import { tracksGrams } from '@/constants/nutritionPortions';
import { PREMIUM } from '@/constants/Premium';
import { useMacros } from '@/hooks/nutrition/useMacros';
import { useNutritionAnalysis } from '@/hooks/nutrition/useNutritionAnalysis';
import { useNutritionLoggerData } from '@/hooks/nutrition/useNutritionLoggerData';
import { useNutritionTipCompletion } from '@/hooks/nutrition/useNutritionTipCompletion';
import { useSaveNutritionProduct } from '@/hooks/nutrition/useSaveNutritionProduct';
import { getDrinkProduct } from '@/locales/drinkCatalog';
import { tips } from '@/locales/tips';
import type { DrinkType } from '@/services/gptServices';
import type { BarcodeProduct, BarcodeProductType } from '@/services/openFoodFacts';
import { willLogLargeMealForEntry } from '@/src/context/storage/lifeStyle/largeMealLifeStyle';
import { getFavoriteMeals } from '@/src/context/storage/nutrition/nutritionStorage';
import type { MealEntry, NutritionData, NutritionEntry, NutritionTrackingContribution } from '@/src/context/storage/nutrition/nutritionTypes';
import { useStorage } from '@/src/context/StorageContext';
import { globalStyles } from '@/src/theme/globalStyles';
import { FOOD_NUTRIENT_PROFILES } from '@/types/nutrition/foodProfiles';
import { roundToOneDecimal, type WeeklyTrackingSignals } from '@/utils/analyzeNutrition';
import { toDateKey, toRecordedAt } from '@/utils/dateUtils';
import { hasAlcohol } from '@/utils/drinkAlcohol';
import { hasCaffeine } from '@/utils/drinkCaffeine';
import { type FoodKey, getFoodProduct, getMealProduct } from '@/utils/foodProduct';
import { getMealsMissingGoalData } from '@/utils/mealsMissingGoalData';
import { scaleNutritionComposition } from '@/utils/nutritionComposition';
import { getNutritionPlansForDate } from '@/utils/nutritionPlansForDate';
import { getNutritionTrackingAnalysis } from '@/utils/nutritionTrackingPrompt';
import { getTipProteinGoal } from '@/utils/resolveNutritionTip';
import { isNutritionTipUntracked } from '@/utils/untrackedNutritionTips';

import { Collapsible } from '../Collapsible';
import CopyMealBottomSheet from '../CopyMealBottomSheet';
import NutritionBreakdown from '../NutritionBreakdown';
import { ThemedModal } from '../ThemedModal';
import { ThemedText } from '../ThemedText';
import AppButton from '../ui/AppButton';
import { CancelButton } from '../ui/CancelButton';
import { Card } from '../ui/Card';
import { IconSymbol } from '../ui/IconSymbol';
import Notice from '../ui/Notice';
import PremiumBottomSheet, { type PremiumBottomSheetRef } from '../ui/PremiumBottomSheet';
import AnalysisStatus from './AnalysisStatus';
import BarcodeInfoBottomSheet from './BarcodeInfoBottomSheet';
import BarcodeScannerBottomSheet from './BarcodeScannerBottomSheet';
import { CatalogSaveContext } from './CatalogSaveContext';
import DrinkPickerBottomSheet from './DrinkPickerBottomSheet';
import EntryEditBottomSheet from './EntryEditBottomSheet';
import FoodIdentificationModal from './FoodIdentificationModal';
import FoodPickerBottomSheet from './FoodPickerBottomSheet';
import { useJournalHeaderAction } from './JournalHeaderAction';
import LifeStyleLoggingInfoModal from './LifeStyleLoggingInfoModal';
import { LoggedDrinksSection } from './LoggedDrinksSection';
import { LoggedMealsSection } from './LoggedMealsSection';
import MacroGoalsCard from './MacroGoalsCard';
import MealLoggerBottomSheet from './MealLoggerBottomSheet';
import { MealNutritionCard } from './MealNutritionCard';
import NutritionAnalysisBottomSheet from './NutritionAnalysisBottomSheet';
import NutritionAnalysisReviewModal from './NutritionAnalysisReviewModal';
import { journalMealLogButtonStyle } from './NutritionLoggerPlaceholder';
import NutritionPlanTargetsSection from './NutritionPlanTargetsSection';
import PackagingAnalysisModal from './PackagingAnalysisModal';
import ProductAmountBottomSheet, { type ProductAmountBottomSheetRef } from './ProductAmountBottomSheet';

interface NutritionLoggerTabProps {
  reanalyzeTipId?: string;
  reanalyzeRequestId?: string;
  onReanalyzeRequestHandled?: () => void;
  preview?: boolean;
  selectedDate: string;
  onTipCompleted?: (targetY?: number) => void;
}

const parseDateKeyLocal = (dateKey: string): Date => {
  const [yearRaw, monthRaw, dayRaw] = dateKey.split('-');
  const year = Number(yearRaw);
  const month = Number(monthRaw);
  const day = Number(dayRaw);
  return new Date(year, month - 1, day);
};

const getStartOfWeekMonday = (date: Date): Date => {
  const result = new Date(date);
  const dayOfWeek = result.getDay();
  const diffToMonday = (dayOfWeek + 6) % 7;
  result.setDate(result.getDate() - diffToMonday);
  result.setHours(0, 0, 0, 0);
  return result;
};

const getWeekBoundsFromDateKey = (
  dateKey: string
): {
  weekStartISO: string;
  weekEndISO: string;
} => {
  const date = parseDateKeyLocal(dateKey);
  const weekStartDate = getStartOfWeekMonday(date);
  const weekEndDate = new Date(weekStartDate);
  weekEndDate.setDate(weekStartDate.getDate() + 6);
  return {
    weekStartISO: toDateKey(weekStartDate),
    weekEndISO: toDateKey(weekEndDate),
  };
};

const NutritionLoggerTab: React.FC<NutritionLoggerTabProps> = ({
  selectedDate,
  onTipCompleted,
  preview,
  reanalyzeTipId,
  reanalyzeRequestId,
  onReanalyzeRequestHandled,
}) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { getCalorieGoal } = useMacros();
  const {
    plans,
    setPlans,
    archivedPlans,
    dailyNutritionTracking,
    lifeStyleLog,
    addNutritionEntry,
    updateNutritionEntry,
    removeNutritionEntry,
    weeklyNutritionTracking,
    setWeeklyNutritionTracking,
    dailyDrinkTracking,
    addDrinkEntry,
    updateDrinkEntry,
    removeDrinkEntry,
    hideBarcodeInfo,
    setHideBarcodeInfo,
    userProfile,
  } = useStorage();
  const { weekStartISO: weekStartKey } = getWeekBoundsFromDateKey(selectedDate);
  const { summary, drinks, recentMeals, dailyNutrition } = useNutritionLoggerData(selectedDate);
  const [copyAnalysisDialog, setCopyAnalysisDialog] = useState<{
    goalNames: string[];
    meal: NutritionData;
    onCopy?: () => void;
    onNext?: () => void;
    updating?: boolean;
    progress?: { current: number; total: number };
    onAnalyze?: () => void;
  } | null>(null);
  const [alcoholInfoRequest, setAlcoholInfoRequest] = useState(0);
  const [caffeineInfoRequest, setCaffeineInfoRequest] = useState(0);
  const [largeMealInfoRequest, setLargeMealInfoRequest] = useState(0);
  const loggedMeals = summary?.entries.filter(entry => entry.type !== 'drink') ?? [];
  const { fulfilledTipsSectionYRef, periodSectionYRef, nutritionPlanTipProgressByPeriod, getCompletionAnimValue, tipRowLocalYByKeyRef, tipRowPeriodByKeyRef } =
    useNutritionTipCompletion({ selectedDate, weekStartKey, onTipCompleted, preview });

  const [selectedNutrition, setSelectedNutrition] = useState<NutritionEntry | null>(null);
  const [selectedNutritionName, setSelectedNutritionName] = useState<string | null>(null);
  const [selectedNutritionEntryId, setSelectedNutritionEntryId] = useState<string | null>(null);
  const [editingEntry, setEditingEntry] = useState<{
    kind: 'meal' | 'drink';
    id: string;
    name: string;
    recordedAt: Date;
  } | null>(null);
  const copyMealBottomSheetRef = useRef<BottomSheetModal>(null);
  const nutritionAnalysisBottomSheetRef = useRef<BottomSheetModal>(null);
  const premiumBottomSheetRef = useRef<PremiumBottomSheetRef>(null);
  const mealLoggerBottomSheetRef = useRef<BottomSheetModal>(null);
  const drinkPickerBottomSheetRef = useRef<BottomSheetModal>(null);
  const foodPickerBottomSheetRef = useRef<BottomSheetModal>(null);
  const productAmountBottomSheetRef = useRef<ProductAmountBottomSheetRef>(null);
  const barcodeScannerBottomSheetRef = useRef<BottomSheetModal>(null);
  const barcodeInfoBottomSheetRef = useRef<BottomSheetModal>(null);
  const handleSelectNutritionEntry = useCallback((entry: NutritionEntry) => {
    setSelectedNutritionEntryId(entry.id);
    setSelectedNutritionName(entry.name);
    setSelectedNutrition(entry);
  }, []);
  const copiedSignalsRef = useRef<WeeklyTrackingSignals | null>(null);
  const handleNutritionEntrySaved = (entry: NutritionEntry) => {
    handleSelectNutritionEntry(entry);
    const signals = copiedSignalsRef.current;
    copiedSignalsRef.current = null;
    if (signals) addWeeklyTrackingContribution(entry.id, selectedDate, signals);
  };
  const requestLargeMealInfo = (entry: NutritionEntry) => {
    const calorieGoal = getCalorieGoal(userProfile.nutritionGoals);
    if (willLogLargeMealForEntry(lifeStyleLog, dailyNutritionTracking, { date: selectedDate, entry }, calorieGoal, userProfile.bedtime)) {
      setLargeMealInfoRequest(current => current + 1);
    }
  };
  const handleSaveBarcodeProduct = useSaveNutritionProduct({
    selectedDate,
    onFoodSaved: handleNutritionEntrySaved,
    onEntryAdded: requestLargeMealInfo,
  });
  const clearSelectedNutrition = useCallback(() => {
    setSelectedNutrition(null);
    setSelectedNutritionEntryId(null);
    setSelectedNutritionName(null);
  }, []);
  const presentNutritionAnalysisSheet = useCallback(() => {
    nutritionAnalysisBottomSheetRef.current?.present();
  }, []);
  const dismissNutritionAnalysisSheet = useCallback(() => {
    nutritionAnalysisBottomSheetRef.current?.dismiss();
  }, []);
  const triggerLightHaptic = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
  }, []);

  const nutritionPlansForDate = useMemo(
    () => getNutritionPlansForDate(selectedDate, plans?.nutrition, archivedPlans?.nutrition),
    [selectedDate, plans?.nutrition, archivedPlans?.nutrition]
  );

  const untrackedNutritionTips = useMemo(() => {
    const planTipIds = new Set(nutritionPlansForDate.map(planTip => planTip.tipId));
    return tips.filter(tip => planTipIds.has(tip.id) && isNutritionTipUntracked(tip, userProfile?.weightKg, getTipProteinGoal(tip, userProfile), PREMIUM));
  }, [nutritionPlansForDate, userProfile]);

  const {
    targets: activeTrackingTargetsForAI,
    keys: activeTrackingKeys,
    prompt: trackingPromptForAI,
  } = useMemo(() => getNutritionTrackingAnalysis(nutritionPlansForDate, true), [nutritionPlansForDate]);

  const {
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
    canReAnalyze,
    closeAnalysisReviewModal,
    toggleReviewFavorite,
    handleToggleDrinkConfirmation,
    handleReAnalyze,
    handleAnalyzeCopiedMeal,
    handleAnalyzePackaging,
    handleClosePackagingModal,
    handleAnalyzePhoto,
    handleAnalyzeBarcodeProduct,
  } = useNutritionAnalysis({
    selectedDate,
    trackingPrompt: trackingPromptForAI,
    trackingTargets: activeTrackingTargetsForAI,
    activeTrackingKeys,
    clearSelectedNutrition,
    presentAnalysisSheet: presentNutritionAnalysisSheet,
    dismissAnalysisSheet: dismissNutritionAnalysisSheet,
  });

  useEffect(() => {
    if (!isAnalysisReviewModalVisible) return;
    Haptics.selectionAsync().catch(() => undefined);
  }, [isAnalysisReviewModalVisible]);

  useEffect(() => {
    setSelectedNutrition(null);
    setSelectedNutritionEntryId(null);
    setSelectedNutritionName(null);
    setEditingEntry(null);
  }, [selectedDate]);

  const updateQueue = useRef({ meals: [] as ReturnType<typeof getMealsMissingGoalData>, total: 0 });
  const { mealsToReanalyze, newGoalCount } = useMemo(() => {
    const meals = (summary?.entries ?? []).filter(entry => entry.type === 'meal');
    const contributions = weeklyNutritionTracking?.[weekStartKey] ?? [];
    const candidates = new Map<string, ReturnType<typeof getMealsMissingGoalData>[number]>();
    let goalCount = 0;
    for (const plan of nutritionPlansForDate) {
      const startedAt = new Date(plan.startedAt);
      if (!Number.isFinite(startedAt.getTime()) || toDateKey(startedAt) !== selectedDate) continue;
      const earlierMeals = meals.filter(meal => new Date(meal.recordedAt) < startedAt);
      const mealsMissingGoal = getMealsMissingGoalData(plan.tipId, earlierMeals, contributions);
      if (mealsMissingGoal.length) goalCount++;
      for (const candidate of mealsMissingGoal) {
        const existing = candidates.get(candidate.meal.id);
        if (existing) {
          existing.missingKeys = [...new Set([...existing.missingKeys, ...candidate.missingKeys])];
        } else {
          candidates.set(candidate.meal.id, candidate);
        }
      }
    }
    return { mealsToReanalyze: [...candidates.values()], newGoalCount: goalCount };
  }, [nutritionPlansForDate, selectedDate, summary?.entries, weekStartKey, weeklyNutritionTracking]);

  const handledReanalysisRequest = useRef<string | undefined>(undefined);
  const openNextMealUpdate = useCallback(() => {
    const { meals, total } = updateQueue.current;
    const candidate = meals.shift();
    if (!candidate) return;
    const { meal, missingKeys } = candidate;
    const goalNames = tips.filter(tip => tip.trackingTargets?.some(target => missingKeys.includes(target.trackingKey))).map(tip => t(`tips:${tip.id}.title`));
    const ingredients = meal.ingredients;
    setCopyAnalysisDialog({
      meal,
      goalNames,
      updating: true,
      progress: { current: total - meals.length, total },
      onAnalyze: ingredients?.length ? () => handleAnalyzeCopiedMeal(ingredients, meal, {}, new Set(missingKeys), meal.id) : undefined,
      onNext: meals.length ? () => openNextMealUpdate() : undefined,
    });
  }, [handleAnalyzeCopiedMeal, t]);

  const startMealUpdates = useCallback(
    (candidates: ReturnType<typeof getMealsMissingGoalData>) => {
      updateQueue.current = { meals: [...candidates], total: candidates.length };
      openNextMealUpdate();
    },
    [openNextMealUpdate]
  );

  useEffect(() => {
    if (preview || !reanalyzeTipId || !reanalyzeRequestId || handledReanalysisRequest.current === reanalyzeRequestId) return;
    handledReanalysisRequest.current = reanalyzeRequestId;
    const meals = (summary?.entries ?? []).filter(entry => entry.type === 'meal');
    const candidates = getMealsMissingGoalData(reanalyzeTipId, meals, weeklyNutritionTracking[weekStartKey] ?? []);
    startMealUpdates(candidates);
    onReanalyzeRequestHandled?.();
  }, [preview, reanalyzeTipId, reanalyzeRequestId, summary?.entries, weeklyNutritionTracking, weekStartKey, startMealUpdates, onReanalyzeRequestHandled]);

  const findWeeklyTrackingContribution = (nutritionEntryId: string, dateKey: string): NutritionTrackingContribution | undefined => {
    const { weekStartISO } = getWeekBoundsFromDateKey(dateKey);

    return weeklyNutritionTracking[weekStartISO]?.find(contribution => contribution.nutritionEntryId === nutritionEntryId);
  };

  const addWeeklyTrackingContribution = (nutritionEntryId: string, dateKey: string, signals: WeeklyTrackingSignals) => {
    const filteredSignals = Object.fromEntries(Object.entries(signals).filter(([key]) => activeTrackingKeys.has(key)));

    if (Object.keys(filteredSignals).length === 0) {
      return;
    }

    const { weekStartISO } = getWeekBoundsFromDateKey(dateKey);

    const contribution: NutritionTrackingContribution = {
      nutritionEntryId,
      date: dateKey,
      signals: filteredSignals,
    };

    setWeeklyNutritionTracking(previous => ({
      ...previous,
      [weekStartISO]: [...(previous[weekStartISO] ?? []), contribution],
    }));
  };

  const removeWeeklyTrackingContribution = (nutritionEntryId: string, dateKey: string) => {
    const { weekStartISO } = getWeekBoundsFromDateKey(dateKey);

    setWeeklyNutritionTracking(previous => {
      const contributions = previous[weekStartISO] ?? [];

      const updatedContributions = contributions.filter(contribution => contribution.nutritionEntryId !== nutritionEntryId);

      if (updatedContributions.length === contributions.length) {
        return previous;
      }

      const next = { ...previous };

      if (updatedContributions.length === 0) {
        delete next[weekStartISO];
      } else {
        next[weekStartISO] = updatedContributions;
      }

      return next;
    });
  };

  const handleRemoveMeal = (mealId: string) => {
    if (mealId === selectedNutritionEntryId) {
      setSelectedNutritionEntryId(null);
      setSelectedNutrition(null);
      setSelectedNutritionName(null);
    }

    removeNutritionEntry(selectedDate, mealId);
    removeWeeklyTrackingContribution(mealId, selectedDate);
  };

  const handleRemoveDrink = (drinkId: string) => {
    const drink = dailyDrinkTracking[selectedDate]?.find(entry => entry.id === drinkId);
    const nutritionEntry = dailyNutritionTracking[selectedDate]?.entries.find(entry => entry.id === drink?.nutritionEntryId);
    if (nutritionEntry?.type === 'drink') {
      handleRemoveMeal(nutritionEntry.id);
      return;
    }
    removeDrinkEntry(selectedDate, drinkId);
  };

  const handleStartEditMeal = (entryId: string, entryName: string) => {
    const entry = dailyNutritionTracking[selectedDate]?.entries.find(item => item.id === entryId);
    if (!entry) return;
    setEditingEntry({ kind: 'meal', id: entryId, name: entryName, recordedAt: new Date(entry.recordedAt) });
  };

  const handleSaveEntryEdit = () => {
    if (!editingEntry) {
      setEditingEntry(null);
      return;
    }

    const name = editingEntry.name.trim();
    if (!name) return;
    const recordedAt = toRecordedAt(selectedDate, editingEntry.recordedAt);
    const nutritionEntries = dailyNutritionTracking[selectedDate]?.entries;
    const saveNutritionEdit = (entry: NutritionEntry) => {
      updateNutritionEntry(selectedDate, entry.id, { name, recordedAt });
      if (Date.parse(entry.recordedAt) !== Date.parse(recordedAt)) {
        requestLargeMealInfo({ ...entry, name, recordedAt });
      }
      if (entry.id === selectedNutritionEntryId) {
        setSelectedNutrition(prev => (prev ? { ...prev, name, recordedAt } : prev));
        setSelectedNutritionName(name);
      }
    };

    if (editingEntry.kind === 'meal') {
      const entry = nutritionEntries?.find(item => item.id === editingEntry.id);
      if (entry) saveNutritionEdit(entry);
    } else {
      updateDrinkEntry(selectedDate, editingEntry.id, { name, recordedAt });
      const drink = dailyDrinkTracking[selectedDate]?.find(entry => entry.id === editingEntry.id);
      const nutritionEntry = nutritionEntries?.find(entry => entry.id === drink?.nutritionEntryId);
      if (nutritionEntry?.type === 'drink') saveNutritionEdit(nutritionEntry);
    }

    setEditingEntry(null);
  };

  const handleStartEditDrink = (drinkId: string) => {
    const drink = dailyDrinkTracking[selectedDate]?.find(item => item.id === drinkId);
    if (!drink) return;
    setEditingEntry({ kind: 'drink', id: drinkId, name: drink.name, recordedAt: new Date(drink.recordedAt) });
  };

  const handleCloseCopyMealModal = () => {
    copyMealBottomSheetRef.current?.dismiss();
  };

  const handleSaveAnalyzedMeal = () => {
    if (!pendingAnalysisReview?.analysis) {
      closeAnalysisReviewModal();
      return;
    }

    const updateMealId = pendingAnalysisReview.updateMealId;
    if (updateMealId) {
      if ((summary?.entries ?? []).some(entry => entry.id === updateMealId && entry.type === 'meal')) {
        const signals = pendingAnalysisReview.weeklyTrackingSignals;
        setWeeklyNutritionTracking(previous => {
          const contributions = previous[weekStartKey] ?? [];
          const existing = contributions.find(contribution => contribution.nutritionEntryId === updateMealId);
          return {
            ...previous,
            [weekStartKey]: [
              ...contributions.filter(contribution => contribution.nutritionEntryId !== updateMealId),
              { nutritionEntryId: updateMealId, date: selectedDate, signals: { ...existing?.signals, ...signals } },
            ],
          };
        });
      }
      closeAnalysisReviewModal();
      openNextMealUpdate();
      return;
    }

    const analysis = pendingAnalysisReview.analysis;
    const { name, ...nutrition } = analysis;
    const recordedAt = toRecordedAt(selectedDate, mealTime);

    const confirmedDrinks = (pendingAnalysisReview.detectedDrinks ?? [])
      .filter(drink => drink.confirmed)
      .map(({ confirmed: _confirmed, catalogMatched: _catalogMatched, ...drink }) => drink);

    const barcodeContext = pendingAnalysisReview.barcodeContext;
    const isDrink = pendingAnalysisReview.catalogDrinkOnly || barcodeContext?.productType === 'drink';
    const newEntry = addNutritionEntry(selectedDate, {
      recordedAt,
      name: name?.trim() || t('journal:nutritionLogger.unnamedMeal'),
      ...nutrition,
      ...(isDrink
        ? { type: 'drink' as const }
        : {
            type: 'meal' as const,
            ...(pendingAnalysisReview.favorite && { favorite: true }),
            ingredients: pendingAnalysisReview.analyzedFoods?.map(
              ({ name: ingredientName, amount, unit, preparation, cookingMethod, cooledAfterCooking, catalogFoodKey }) => ({
                name: ingredientName,
                amount,
                unit,
                preparation,
                cookingMethod,
                cooledAfterCooking,
                catalogFoodKey,
              })
            ),
          }),
    });

    const nutritionEntryId = newEntry.id;
    requestLargeMealInfo(newEntry);
    if (barcodeContext?.productType === 'drink') {
      const product = barcodeContext.product;
      addDrinkEntry(selectedDate, {
        nutritionEntryId,
        recordedAt,
        type: product.drinkType ?? 'drink',
        name: product.name,
        amountMl: barcodeContext.amount,
        alcoholPercent: product.alcoholPercent,
        caffeinated: hasCaffeine({ type: product.drinkType, caffeinated: product.caffeinated }),
        source: 'manual',
      });
      if (hasAlcohol({ type: product.drinkType, alcoholPercent: product.alcoholPercent })) setAlcoholInfoRequest(current => current + 1);
      if (hasCaffeine({ type: product.drinkType, caffeinated: product.caffeinated })) setCaffeineInfoRequest(current => current + 1);
    }

    addWeeklyTrackingContribution(nutritionEntryId, selectedDate, pendingAnalysisReview.weeklyTrackingSignals);

    confirmedDrinks.forEach(drink => {
      addDrinkEntry(selectedDate, {
        nutritionEntryId,
        ...drink,
        recordedAt,
        source: 'meal_analysis',
      });
    });
    if (confirmedDrinks.some(hasAlcohol)) setAlcoholInfoRequest(current => current + 1);
    if (confirmedDrinks.some(hasCaffeine)) {
      setCaffeineInfoRequest(current => current + 1);
    }

    setSelectedNutritionEntryId(nutritionEntryId);
    setSelectedNutritionName(newEntry.name);
    setSelectedNutrition(newEntry);

    setAnalysisResult(t(isDrink ? 'journal:nutritionLogger.drinkAnalysisSaved' : 'journal:nutritionLogger.mealAnalysisSaved'));
    triggerLightHaptic();
    closeAnalysisReviewModal();
  };

  const favoriteMeals = useMemo(() => getFavoriteMeals(dailyNutritionTracking), [dailyNutritionTracking]);
  const toggleFavorite = (meal: MealEntry) => {
    const date = Object.keys(dailyNutritionTracking).find(key => dailyNutritionTracking[key].entries.some(entry => entry.id === meal.id));
    if (date) updateNutritionEntry(date, meal.id, { favorite: !meal.favorite });
  };

  const handleCopyMeal = (sourceEntry: MealEntry) => {
    handleCloseCopyMealModal();
    const product = getMealProduct(sourceEntry);
    requestAnimationFrame(() => productAmountBottomSheetRef.current?.present(product));
  };

  const handleAddManualDrink = (type: DrinkType) => {
    drinkPickerBottomSheetRef.current?.dismiss();
    const product = getDrinkProduct(type, t(`journal:nutritionLogger.drinkTypes.${type}`));
    requestAnimationFrame(() => productAmountBottomSheetRef.current?.present(product));
  };

  const handleSaveProductAmount = (product: BarcodeProduct, amount: number, productType: BarcodeProductType, time?: Date) => {
    productAmountBottomSheetRef.current?.dismiss();
    const save = (signals: WeeklyTrackingSignals | null = null) => {
      copiedSignalsRef.current = signals;
      handleSaveBarcodeProduct(product, amount, productType, time);
      if (productType !== 'drink') return;
      if (hasAlcohol({ type: product.drinkType, alcoholPercent: product.alcoholPercent })) setAlcoholInfoRequest(current => current + 1);
      if (hasCaffeine({ type: product.drinkType, caffeinated: product.caffeinated })) setCaffeineInfoRequest(current => current + 1);
    };

    const source = recentMeals.find(meal => meal.id === product.sourceMealId) ?? favoriteMeals.find(meal => meal.id === product.sourceMealId);
    if (!source) {
      save();
      return;
    }

    const factor = amount / 100;
    const foods = (source.ingredients ?? []).map(food => ({ ...food, amount: food.amount * factor }));
    const sourceSignals = findWeeklyTrackingContribution(source.id, toDateKey(new Date(source.recordedAt)))?.signals ?? {};
    const gramKeys = new Set(tips.flatMap(tip => (tip.trackingTargets ?? []).filter(target => tracksGrams(target)).map(target => target.trackingKey)));
    const signals: WeeklyTrackingSignals = Object.fromEntries(
      Object.entries(sourceSignals).map(([key, value]) => [key, typeof value === 'number' && gramKeys.has(key) ? value * factor : value])
    );

    const catalogProfiles = foods.map(food => (food.unit === 'g' && food.catalogFoodKey ? FOOD_NUTRIENT_PROFILES[food.catalogFoodKey] : undefined));
    const allCatalogFoods = foods.length > 0 && catalogProfiles.every(Boolean);
    for (const key of gramKeys) {
      if (Object.hasOwn(signals, key) || !activeTrackingKeys.has(key)) continue;
      const grams = foods.reduce((sum, food, index) => (catalogProfiles[index]?.catalogTrackingGrams?.includes(key) ? sum + food.amount : sum), 0);
      if (allCatalogFoods || grams > 0) signals[key] = grams;
    }

    const missingKeys = new Set(
      activeTrackingTargetsForAI
        .filter(target => target.aiInstruction?.trim() && !Object.hasOwn(sourceSignals, target.key) && !(allCatalogFoods && gramKeys.has(target.key)))
        .map(target => target.key)
    );
    if (!missingKeys.size) {
      save(signals);
      return;
    }

    const goalNames = tips.filter(tip => (tip.trackingTargets ?? []).some(target => missingKeys.has(target.trackingKey))).map(tip => t(`tips:${tip.id}.title`));
    const composition = product.composition;
    const meal = { ...scaleNutritionComposition(composition ?? source, factor), name: product.name };
    const onAnalyze = foods.length && composition ? () => handleAnalyzeCopiedMeal(foods, meal, signals, missingKeys) : undefined;
    setCopyAnalysisDialog({
      goalNames,
      meal,
      onCopy: () => save(signals),
      onAnalyze,
    });
  };

  const handleChooseFood = (key: FoodKey) => {
    foodPickerBottomSheetRef.current?.dismiss();
    const product = getFoodProduct(key, t(`food:foods.${key}.name`, { defaultValue: key }));
    requestAnimationFrame(() => productAmountBottomSheetRef.current?.present(product));
  };

  const handleSelectLoggedDrink = (drinkId: string) => {
    const drink = dailyDrinkTracking[selectedDate]?.find(item => item.id === drinkId);

    if (!drink) return;

    const nutritionEntry = drink.nutritionEntryId
      ? dailyNutritionTracking[selectedDate]?.entries.find(entry => entry.id === drink.nutritionEntryId && entry.type === 'drink')
      : undefined;

    setSelectedNutritionName(drink.name);

    if (!nutritionEntry) {
      setSelectedNutritionEntryId(null);
      setSelectedNutrition(null);
      return;
    }

    setSelectedNutritionEntryId(nutritionEntry.id);
    setSelectedNutrition(nutritionEntry);
  };

  const todayKey = toDateKey(new Date());
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowKey = toDateKey(tomorrow);
  const upcomingDailyGoals = selectedDate === todayKey && !preview
    ? (plans?.nutrition ?? []).filter(entry =>
        toDateKey(new Date(entry.startedAt)) === tomorrowKey &&
        tips.some(tip => tip.id === entry.tipId && tip.targetPeriod === 'daily')
      )
    : [];

  const startGoalsToday = (ids: string[]) => {
    const selectedIds = new Set(ids);
    const now = new Date();
    if (toDateKey(now) !== todayKey) return;
    const timestamp = now.toISOString();
    setPlans(previous => ({
      ...previous,
      nutrition: previous.nutrition.map(entry =>
        selectedIds.has(entry.id) && toDateKey(new Date(entry.startedAt)) === tomorrowKey
          ? { ...entry, startedAt: timestamp, editedAt: timestamp, editedBy: 'you' }
          : entry
      ),
    }));
  };

  const isFutureSelectedDate = selectedDate > todayKey;

  const copyMealSheetSnapPoints = useMemo(() => ['45%', '75%'], []);

  const logAction = useMemo(
    () => (
      <AppButton
        title={isAnalyzing ? t('journal:nutritionLogger.analyzing') : t('journal:nutritionLogger.addNutrition')}
        onPress={() => mealLoggerBottomSheetRef.current?.present()}
        disabled={isAnalyzing}
        variant="primary"
        icon="camera"
        rightIcon="sparkles"
        content={isAnalyzing ? <AnalysisStatus /> : null}
        style={journalMealLogButtonStyle}
      />
    ),
    [isAnalyzing, t]
  );
  const inlineLogAction = useJournalHeaderAction(logAction);

  const content = (
    <KeyboardAvoidingView style={globalStyles.flex1} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.container}>
        {inlineLogAction}
        {!preview && mealsToReanalyze.length > 0 && (
          <Notice variant="warning">
            <Collapsible
              title={t('common:plan.mealsToReanalyze', { count: mealsToReanalyze.length })}
              initialCollapsed
              chevronPosition="right"
              contentStyle={styles.mealUpdateNoticeContent}
            >
              <ThemedText type="caption">{t('journal:nutritionLogger.copyAnalysis.journalWarning', { count: newGoalCount })}</ThemedText>
              <AppButton
                title={t('common:plan.updateLoggedMeals', { count: mealsToReanalyze.length })}
                variant="primary"
                icon="sync"
                style={styles.updateMealsButton}
                onPress={() => startMealUpdates(mealsToReanalyze)}
              />
            </Collapsible>
          </Notice>
        )}
        {userProfile.trackMacros !== false && <MacroGoalsCard totals={summary?.totals} />}
        {isFutureSelectedDate && (
          <ThemedText
            type="caption"
            style={[
              styles.futureDateHint,
              {
                color: colors.textMuted,
              },
            ]}
          >
            {t('journal:nutritionLogger.futureDateLocked')}
          </ThemedText>
        )}
        {!!selectedNutritionName && (
          <Card
            style={{
              borderRadius: globalStyles.borders.borderRadius,
            }}
          >
            <ThemedText type="title3">
              {t('journal:nutritionLogger.nutritionTitleWithName', {
                name: selectedNutritionName,
              })}
            </ThemedText>
            {selectedNutrition ? (
              <NutritionBreakdown nutrition={selectedNutrition} keyPrefix="meal" existingDataOnly />
            ) : (
              <ThemedText type="default" style={{ color: colors.textMuted }}>
                {t('journal:nutritionLogger.nutritionUnavailable')}
              </ThemedText>
            )}
          </Card>
        )}
        {summary && (
          <Card
            style={{
              borderRadius: globalStyles.borders.borderRadius,
            }}
          >
            <Collapsible
              title={t('journal:nutritionLogger.summaryTitle')}
              titleType="title3"
              initialCollapsed
              rightContent={
                <View style={styles.summaryQuickRow}>
                  <View style={styles.summaryQuickItem}>
                    <IconSymbol name="flame" size={14} color={colors.textMuted} />
                    <ThemedText type="caption">{Math.round(summary.totals.calories)}</ThemedText>
                  </View>
                  <View style={styles.summaryQuickItem}>
                    <IconSymbol name="fiber" size={14} color={colors.textMuted} />
                    <ThemedText type="caption">{summary.totals.fiber.toFixed(1)} g</ThemedText>
                  </View>
                </View>
              }
            >
              <NutritionBreakdown nutrition={dailyNutrition} keyPrefix="daily" existingDataOnly />
            </Collapsible>
          </Card>
        )}
        {loggedMeals.length > 0 && (
          <LoggedMealsSection onToggleFavorite={toggleFavorite} meals={loggedMeals} onEdit={handleStartEditMeal} onDelete={handleRemoveMeal} onSelect={handleSelectNutritionEntry} />
        )}
        {drinks.length > 0 && (
          <LoggedDrinksSection drinks={drinks} onEdit={handleStartEditDrink} onDelete={handleRemoveDrink} onSelect={handleSelectLoggedDrink} />
        )}
        <NutritionPlanTargetsSection
          upcomingDailyGoals={upcomingDailyGoals}
          onStartToday={startGoalsToday}
          untrackedTips={untrackedNutritionTips}
          userProfile={userProfile}
          onDiscoverPremium={() => premiumBottomSheetRef.current?.present()}
          fulfilledTipsSectionYRef={fulfilledTipsSectionYRef}
          periodSectionYRef={periodSectionYRef}
          nutritionPlanTipProgressByPeriod={nutritionPlanTipProgressByPeriod}
          getCompletionAnimValue={getCompletionAnimValue}
          tipRowLocalYByKeyRef={tipRowLocalYByKeyRef}
          tipRowPeriodByKeyRef={tipRowPeriodByKeyRef}
        />
        {userProfile.trackMacros === false && <MacroGoalsCard totals={summary?.totals} />}
        <PackagingAnalysisModal
          visible={isPackagingModalVisible}
          initialMealImage={packagingMealImage}
          onClose={handleClosePackagingModal}
          onAnalyze={handleAnalyzePackaging}
        />
        <FoodIdentificationModal
          mealName={foodReviewMealName}
          onMealNameChange={setFoodReviewMealName}
          value={foodReviewFoods}
          drinks={foodReviewDrinks}
          onToggleDrink={toggleFoodReviewDrink}
          onChange={setFoodReviewFoods}
          onClose={() => setFoodReviewFoods(null)}
          onConfirm={confirmFoods}
        />
        {copyAnalysisDialog && (
          <ThemedModal visible title={t('journal:nutritionLogger.copyAnalysis.title')} onClose={() => setCopyAnalysisDialog(null)} showCancelButton={false}>
            {copyAnalysisDialog.progress && (
              <ThemedText type="caption" style={[styles.copyAnalysisProgress, { color: colors.textMuted }]}>
                {t('journal:nutritionLogger.copyAnalysis.progress', copyAnalysisDialog.progress)}
              </ThemedText>
            )}
            <ScrollView style={styles.copyAnalysisScroll}>
              <View style={styles.copyAnalysisMeal}>
                <MealNutritionCard nutrition={copyAnalysisDialog.meal} />
              </View>
              <ThemedText>{t('journal:nutritionLogger.copyAnalysis.message')}</ThemedText>
              <View style={styles.copyAnalysisGoals}>
                {copyAnalysisDialog.goalNames.map(name => (
                  <View key={name} style={styles.copyAnalysisGoalRow}>
                    {copyAnalysisDialog.goalNames.length > 1 && <ThemedText>•</ThemedText>}
                    <ThemedText type="defaultSemiBold" style={styles.copyAnalysisGoalName}>
                      {name}
                    </ThemedText>
                  </View>
                ))}
              </View>
              {!copyAnalysisDialog.onAnalyze && <Notice variant="warning" message={t('journal:nutritionLogger.copyAnalysis.noIngredients')} />}
              <View style={styles.copyAnalysisActions}>
                <AppButton
                  title={t(copyAnalysisDialog.updating ? 'journal:nutritionLogger.copyAnalysis.update' : 'journal:nutritionLogger.copyAnalysis.analyze')}
                  variant="primary"
                  disabled={!copyAnalysisDialog.onAnalyze}
                  onPress={() => {
                    setCopyAnalysisDialog(null);
                    copyAnalysisDialog.onAnalyze?.();
                  }}
                />
                {(copyAnalysisDialog.onCopy || copyAnalysisDialog.onNext) && (
                  <AppButton
                    title={t(copyAnalysisDialog.updating ? 'journal:nutritionLogger.copyAnalysis.skipMeal' : 'journal:nutritionLogger.copyAnalysis.copyOnly')}
                    variant="secondary"
                    onPress={() => {
                      setCopyAnalysisDialog(null);
                      (copyAnalysisDialog.onCopy ?? copyAnalysisDialog.onNext)?.();
                    }}
                  />
                )}
                <CancelButton onPress={() => setCopyAnalysisDialog(null)} />
              </View>
            </ScrollView>
          </ThemedModal>
        )}
        <NutritionAnalysisReviewModal
          visible={isAnalysisReviewModalVisible}
          pendingReview={pendingAnalysisReview}
          analysisResult={analysisResult}
          mealTime={mealTime}
          onMealTimeChange={setMealTime}
          isAnalyzing={isAnalyzing}
          canReAnalyze={canReAnalyze}
          onReAnalyze={handleReAnalyze}
          onToggleFavorite={toggleReviewFavorite}
          onToggleDrink={handleToggleDrinkConfirmation}
          onClose={closeAnalysisReviewModal}
          onSave={handleSaveAnalyzedMeal}
        />
        <EntryEditBottomSheet
          visible={editingEntry !== null}
          title={t(editingEntry?.kind === 'drink' ? 'journal:nutritionLogger.editDrinkTitle' : 'journal:nutritionLogger.editMealTitle')}
          nameLabel={t(editingEntry?.kind === 'drink' ? 'journal:nutritionLogger.drinkNameLabel' : 'journal:nutritionLogger.mealNameLabel')}
          timeLabel={t(editingEntry?.kind === 'drink' ? 'journal:nutritionLogger.drinkTime' : 'journal:nutritionLogger.mealTime')}
          name={editingEntry?.name ?? ''}
          recordedAt={editingEntry?.recordedAt ?? new Date()}
          onNameChange={name => setEditingEntry(current => (current ? { ...current, name } : current))}
          onRecordedAtChange={recordedAt => setEditingEntry(current => (current ? { ...current, recordedAt } : current))}
          onClose={() => setEditingEntry(null)}
          onSave={handleSaveEntryEdit}
        />
        <CopyMealBottomSheet
          copyMealBottomSheetRef={copyMealBottomSheetRef}
          copyMealSheetSnapPoints={copyMealSheetSnapPoints}
          colors={colors}
          styles={styles}
          t={t}
          recentMeals={recentMeals}
          favoriteMeals={favoriteMeals}
          onToggleFavorite={toggleFavorite}
          handleCopyMeal={handleCopyMeal}
          roundToOneDecimal={roundToOneDecimal}
        />
        <NutritionAnalysisBottomSheet
          ref={nutritionAnalysisBottomSheetRef}
          image={packagingMealImage}
          ingredients={analyzingFoods}
          catalogIngredients={analyzingCatalogFoods}
          isAnalyzing={isAnalyzing}
        />
        <PremiumBottomSheet ref={premiumBottomSheetRef} />
        <MealLoggerBottomSheet
          ref={mealLoggerBottomSheetRef}
          onDiscoverPremium={() => premiumBottomSheetRef.current?.present()}
          onAnalyzePhoto={handleAnalyzePhoto}
          onScanBarcode={() => {
            requestAnimationFrame(() => {
              if (hideBarcodeInfo) {
                barcodeScannerBottomSheetRef.current?.present();
              } else {
                barcodeInfoBottomSheetRef.current?.present();
              }
            });
          }}
          onPreviousMeal={() => {
            requestAnimationFrame(() => {
              copyMealBottomSheetRef.current?.present();
            });
          }}
          onShowBarcodeInfo={() => {
            barcodeInfoBottomSheetRef.current?.present();
          }}
          onChooseFood={() => {
            requestAnimationFrame(() => {
              foodPickerBottomSheetRef.current?.present();
            });
          }}
          onAddDrink={() => {
            requestAnimationFrame(() => {
              drinkPickerBottomSheetRef.current?.present();
            });
          }}
        />
        <FoodPickerBottomSheet ref={foodPickerBottomSheetRef} onSelect={handleChooseFood} />
        <DrinkPickerBottomSheet ref={drinkPickerBottomSheetRef} onSelect={handleAddManualDrink} />
        <ProductAmountBottomSheet
          onAnalyzePremium={handleAnalyzeBarcodeProduct}
          onDiscoverPremium={() => premiumBottomSheetRef.current?.present()}
          ref={productAmountBottomSheetRef}
          onSave={handleSaveProductAmount}
        />
        <LifeStyleLoggingInfoModal requestKey={caffeineInfoRequest} kind="caffeine" />
        <LifeStyleLoggingInfoModal requestKey={alcoholInfoRequest} kind="alcohol" />
        <LifeStyleLoggingInfoModal requestKey={largeMealInfoRequest} kind="largeMeal" />
        <BarcodeInfoBottomSheet
          ref={barcodeInfoBottomSheetRef}
          onContinue={() => {
            setTimeout(() => {
              barcodeScannerBottomSheetRef.current?.present();
            }, 250);
          }}
          onUsePhotoAnalysis={handleAnalyzePhoto}
          onDontShowAgainChange={setHideBarcodeInfo}
        />
        <BarcodeScannerBottomSheet
          ref={barcodeScannerBottomSheetRef}
          onProductFound={product => {
            barcodeScannerBottomSheetRef.current?.dismiss();

            requestAnimationFrame(() => {
              productAmountBottomSheetRef.current?.present(product);
            });
          }}
        />
      </View>
    </KeyboardAvoidingView>
  );
  return <CatalogSaveContext.Provider value={handleSaveBarcodeProduct}>{content}</CatalogSaveContext.Provider>;
};

const styles = StyleSheet.create({
  mealUpdateNoticeContent: { marginLeft: 0 },
  updateMealsButton: { marginTop: 8 },
  copyAnalysisProgress: { marginTop: -12, marginBottom: 12, textAlign: 'center' },
  copyAnalysisScroll: { width: '100%', flexGrow: 0 },
  copyAnalysisMeal: { marginBottom: 16 },
  copyAnalysisGoals: { marginTop: 12 },
  copyAnalysisGoalRow: { flexDirection: 'row', gap: 8 },
  copyAnalysisGoalName: { flexShrink: 1, fontWeight: '700' },
  copyAnalysisActions: { gap: 8, marginTop: 24, width: '100%' },
  container: {
    flex: 1,
  },
  futureDateHint: {
    textAlign: 'center',
    marginTop: -6,
    marginBottom: 12,
  },
  copyMealModalContent: {
    width: '100%',
    gap: 10,
    paddingHorizontal: 16,
    paddingBottom: 50,
  },
  copyMealSheetTitle: {
    paddingTop: 8,
    marginBottom: 6,
    textAlign: 'center',
  },
  copyMealModalScroll: {
    width: '100%',
  },
  copyMealOption: {
    width: '100%',
    borderRadius: 5,
    paddingHorizontal: 12,
    paddingVertical: 1,
  },
  copyMealStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  copyMealOptionName: {
    flex: 1,
    marginRight: 8,
  },
  copyMealStatsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
  },
  copyMealStatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  copyMealStatText: {
    fontSize: 13,
  },
  copyMealEmptyText: {
    textAlign: 'center',
  },
  editMealModalContent: {
    width: '100%',
  },
  summaryQuickRow: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  summaryQuickItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
});

export default NutritionLoggerTab;
