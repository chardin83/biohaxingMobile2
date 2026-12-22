import { BottomSheetModal, BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme } from 'expo-router/react-navigation';
import React, { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ImageSourcePropType } from 'react-native';
import { Image, Pressable, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { Collapsible } from '@/components/Collapsible';
import ProductAmountBottomSheet, { type ProductAmountBottomSheetRef } from '@/components/journal/ProductAmountBottomSheet';
import { ThemedText } from '@/components/ThemedText';
import { useBottomSheetDesign } from '@/components/ui/BottomSheetDesign';
import Container from '@/components/ui/Container';
import DiscreetButton from '@/components/ui/DiscreetButton';
import { IconSymbol } from '@/components/ui/IconSymbol';
import { isAminoAcidTargetTag } from '@/constants/aminoAcids';
import { type FiberSubtype, isFiberSubtypeTargetTag, isFiberTargetTag } from '@/constants/fiber';
import { isMineralTargetTag } from '@/constants/minerals';
import { isNutrientTargetTag, type NutrientType } from '@/constants/nutrients';
import { dailyGramsForWeeklyGoal } from '@/constants/nutritionPortions';
import { isPolyphenolTargetTag } from '@/constants/polyphenols';
import { isVitaminTargetTag } from '@/constants/vitamins';
import { useSaveNutritionProduct } from '@/hooks/nutrition/useSaveNutritionProduct';
import { getDrinkImage, getDrinkProduct } from '@/locales/drinkCatalog';
import { useSupplementMap } from '@/locales/supplements';
import { getTipTargetIconName, type NutrientTag, tips } from '@/locales/tips';
import { getNutritionCompletion } from '@/services/targetProgress/completedNutritionProgress';
import { normalizeNutritionTargets } from '@/services/targetProgress/normalizeNutritionTargets';
import { resolveDailyNutritionTargetDetails, toGrams, toMicrograms, toMilligrams } from '@/services/targetProgress/nutritionTargetProgress';
import { aggregateWeeklyNutritionTracking } from '@/services/targetProgress/nutritionTracking';
import {
  DailyNutritionSummary,
  NutritionEntry,
  NutritionTrackingContribution,
  WeeklyNutritionValue,
  WeeklyTrackingItem,
} from '@/src/context/storage/nutrition/nutritionTypes';
import { useStorage } from '@/src/context/StorageContext';
import { Supplement } from '@/src/domain/Supplement';
import { FOOD_IMAGES, FOOD_NUTRIENT_PROFILES, type FoodServing } from '@/types/nutrition/foodProfiles';
import { type NutritionTargetUnit } from '@/types/nutrition/nutritionTargets';
import { formatMonthDayRange, fromDateKey, toDateKey } from '@/utils/dateUtils';
import { type FoodKey, getFoodProduct } from '@/utils/foodProduct';
import { formatWithUnit } from '@/utils/formatters';
import { getNutritionTargetMedalEmoji, getNutritionTargetMedalType } from '@/utils/medals';
import { getTipMacroGoals, getTipProteinGoal } from '@/utils/resolveNutritionTip';

type ContributingNutritionEntry = {
  id: string;
  dateKey: string;
  name: string;
  amount: number;
  trackedItems?: string[];
};

type RouteParamValue = string | string[] | undefined;

const parseNumber = (value: RouteParamValue): number => {
  const raw = Array.isArray(value) ? value[0] : value;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return 0;
  return Math.max(0, parsed);
};

const parseCommaSeparated = (value: RouteParamValue): string[] => {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw) return [];
  return raw
    .split(',')
    .map(entry => entry.trim())
    .filter(Boolean);
};

const parseTargetUnit = (value: RouteParamValue): NutritionTargetUnit | null => {
  const raw = (Array.isArray(value) ? value[0] : value)?.toLowerCase();
  if (raw === 'mg' || raw === 'g' || raw === 'μg' || raw === 'plants' || raw === 'items' || raw === 'count') {
    return raw;
  }
  return null;
};

const isSupplementEligibleUnit = (unit: NutritionTargetUnit): unit is 'mg' | 'g' | 'μg' => unit === 'mg' || unit === 'g' || unit === 'μg';

const addDays = (dateKey: string, days: number): string => {
  const nextDate = fromDateKey(dateKey);
  if (Number.isNaN(nextDate.getTime())) {
    return toDateKey(new Date());
  }

  nextDate.setDate(nextDate.getDate() + days);
  return toDateKey(nextDate);
};

const formatDateLabel = (dateKey: string, language: string): string => {
  const date = fromDateKey(dateKey);
  if (Number.isNaN(date.getTime())) {
    return dateKey;
  }

  return date.toLocaleDateString(language, {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

const getWeekStartMonday = (date: Date): Date => {
  const result = new Date(date);
  const diff = (result.getDay() + 6) % 7;
  result.setDate(result.getDate() - diff);
  result.setHours(0, 0, 0, 0);
  return result;
};

const getWeekBoundsFromDateKey = (dateKey: string): { weekStartKey: string; weekEndKey: string } => {
  const weekStart = getWeekStartMonday(fromDateKey(dateKey));
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 6);

  return {
    weekStartKey: toDateKey(weekStart),
    weekEndKey: toDateKey(weekEnd),
  };
};

const getDateKeysInRange = (startKey: string, endKey: string): string[] => {
  const keys: string[] = [];
  let cursor = startKey;

  while (cursor <= endKey) {
    keys.push(cursor);
    cursor = addDays(cursor, 1);
  }

  return keys;
};

const getDiscreteTrackingAmounts = (
  trackingValue?: WeeklyNutritionValue
): {
  foodAmount: number;
  supplementAmount: number;
} => {
  let foodAmount = 0;

  if (typeof trackingValue === 'number') {
    foodAmount = trackingValue;
  } else if (Array.isArray(trackingValue)) {
    foodAmount = trackingValue.length;
  }

  return {
    foodAmount: Math.max(0, foodAmount),
    supplementAmount: 0,
  };
};

const calculateIntakeForTarget = (
  targetTag: string,
  targetUnit: NutritionTargetUnit,
  nutritionSummaries: Array<DailyNutritionSummary | undefined>,
  supplementsForPeriod: Supplement[],
  trackingValue?: WeeklyNutritionValue
): {
  foodAmount: number;
  supplementAmount: number;
} => {
  if (targetUnit === 'items' || targetUnit === 'count' || targetUnit === 'plants') {
    return getDiscreteTrackingAmounts(trackingValue);
  }

  if (!isSupplementEligibleUnit(targetUnit)) {
    return {
      foodAmount: 0,
      supplementAmount: 0,
    };
  }

  const foodAmount = isEntryTargetTag(targetTag) ? nutritionSummaries.reduce(
    (sum, summary) =>
      sum + (summary?.entries ?? []).reduce((entrySum, entry) => entrySum + getNutritionEntryContributionForTarget(entry, targetTag, targetUnit), 0),
    0
  ) : 0;

  const supplementAmount = supplementsForPeriod.reduce(
    (sum, supplement) => sum + getSupplementContributionForTargetUnit(Number(supplement.quantity) || 0, (supplement.unit || '').toLowerCase(), targetUnit),
    0
  );

  return {
    foodAmount: Math.max(0, foodAmount),
    supplementAmount: Math.max(0, supplementAmount),
  };
};
const aggregateTrackingValue = (contributions: NutritionTrackingContribution[], trackingKey: string): WeeklyNutritionValue | undefined => {
  const values = contributions.map(contribution => contribution.signals[trackingKey]).filter((value): value is WeeklyNutritionValue => value !== undefined);

  if (values.length === 0) {
    return undefined;
  }

  if (values.every((value): value is number => typeof value === 'number')) {
    return values.reduce((sum, value) => sum + value, 0);
  }

  const items = values.flatMap(value => (Array.isArray(value) ? value : []));

  const uniqueItems = new Map<string, WeeklyTrackingItem>();

  items.forEach(item => {
    const key = item.en.trim().toLowerCase();

    if (key) {
      uniqueItems.set(key, item);
    }
  });

  return Array.from(uniqueItems.values());
};
const getSupplementContributionForTargetUnit = (quantity: number, unit: string, targetUnit: 'mg' | 'g' | 'μg'): number => {
  if (!quantity) return 0;
  if (targetUnit === 'mg') return toMilligrams(quantity, unit) ?? 0;
  if (targetUnit === 'g') return toGrams(quantity, unit) ?? 0;
  return toMicrograms(quantity, unit) ?? 0;
};

const getTargetValueFromMilligrams = (value: number, targetUnit: NutritionTargetUnit): number => (targetUnit === 'μg' ? value * 1000 : value);

type EntryTargetTag = NutrientTag | FiberSubtype | NutrientType;

const isFoodNutrientTag = (tag: string): tag is NutrientTag =>
  isMineralTargetTag(tag) || isVitaminTargetTag(tag) || isAminoAcidTargetTag(tag) || isFiberTargetTag(tag) || isPolyphenolTargetTag(tag);

const isEntryTargetTag = (tag: string): tag is EntryTargetTag =>
  isFoodNutrientTag(tag) || isFiberSubtypeTargetTag(tag) || isNutrientTargetTag(tag);

const nutrientReaders: Record<NutrientType, (entry: NutritionEntry) => number | undefined> = {
  caffeine: entry => entry.caffeineMg,
  spermidine: entry => entry.spermidineMg,
  ergothioneine: entry => entry.ergothioneineMg,
  lycopene: entry => entry.carotenoidsByType?.lycopene,
  lutein_zeaxanthin: entry => entry.carotenoidsByType?.lutein_zeaxanthin,
  coq10: entry => entry.vitaminLikeByType?.coq10,
};

const getNutritionEntryContributionForTarget = (entry: NutritionEntry, targetTag: EntryTargetTag, targetUnit: NutritionTargetUnit): number => {
  if (targetUnit === 'items' || targetUnit === 'count' || targetUnit === 'plants') return 0;
  if (isFiberSubtypeTargetTag(targetTag)) return Number(entry.fiberSubtypeTotals?.[targetTag]) || 0;
  if (isFiberTargetTag(targetTag)) return Number(entry.fiberByType?.[targetTag]) || 0;

  let amount: number | undefined;
  if (isNutrientTargetTag(targetTag)) amount = nutrientReaders[targetTag](entry);
  else if (isMineralTargetTag(targetTag)) amount = entry.mineralsByType?.[targetTag];
  else if (isVitaminTargetTag(targetTag)) amount = entry.vitaminsByType?.[targetTag];
  else if (isAminoAcidTargetTag(targetTag)) amount = entry.aminoAcidsByType?.[targetTag];
  else if (isPolyphenolTargetTag(targetTag)) amount = entry.polyphenolByType?.[targetTag];

  return getTargetValueFromMilligrams(Number(amount) || 0, targetUnit);
};

const getContributingNutritionEntriesForTarget = (
  entries: NutritionEntry[],
  selectedDateKey: string,
  targetTag: EntryTargetTag,
  targetUnit: NutritionTargetUnit,
  t: (key: string) => string
): ContributingNutritionEntry[] =>
  entries
    .map(entry => ({
      id: entry.id,
      dateKey: selectedDateKey,
      name: entry.name?.trim() || t('journal:nutritionLogger.unnamedEntry'),
      amount: getNutritionEntryContributionForTarget(entry, targetTag, targetUnit),
    }))
    .filter(entry => entry.amount > 0)
    .sort((left, right) => right.amount - left.amount);

const isFoodProfileKey = (key: string): key is keyof typeof FOOD_NUTRIENT_PROFILES => key in FOOD_NUTRIENT_PROFILES;

const ContributingMealsSection = ({
  colors,
  t,
  contributingMeals,
  amountUnit,
  targetTagParam,
  targetLabel,
  emptyText,
  language,
}: {
  colors: any;
  t: (key: string) => string;
  contributingMeals: Array<{
    id: string;
    dateKey: string;
    name: string;
    amount: number;
    trackedItems?: string[];
  }>;
  amountUnit: string;
  targetTagParam: string;
  targetLabel: string;
  emptyText: string;
  language: string;
}) => {
  if (contributingMeals.length === 0) {
    return (
      <View style={[styles.mealsSection, { borderColor: colors.borderLight ?? colors.border }]}>
        <ThemedText type="title3" style={styles.supplementHeading}>
          {t('journal:tip-target-details.meals.title')}
        </ThemedText>
        <ThemedText type="caption" style={{ color: colors.textMuted }}>
          {emptyText}
        </ThemedText>
      </View>
    );
  }

  return (
    <View style={[styles.mealsSection, { borderColor: colors.borderLight ?? colors.border }]}>
      <ThemedText type="title3" style={styles.supplementHeading}>
        {t('journal:tip-target-details.meals.title')}
      </ThemedText>
      <View style={styles.mealsList}>
        {contributingMeals.map(meal => (
          <View key={meal.id} style={styles.mealContributionCard}>
            <Collapsible
              title={meal.name}
              titleType="default"
              initialCollapsed
              rightContent={
                <ThemedText type="defaultSemiBold" style={styles.mealContributionAmount}>
                  {formatWithUnit(meal.amount, amountUnit, targetTagParam)}
                </ThemedText>
              }
              accessibilityLabel={meal.name}
            >
              <View style={styles.mealContributionDetails}>
                <ThemedText type="caption" style={{ color: colors.textMuted }}>
                  {formatDateLabel(meal.dateKey, language)}
                </ThemedText>
                {meal.trackedItems && meal.trackedItems.length > 0 ? (
                  <View style={styles.mealContributionItems}>
                    {meal.trackedItems.map(item => (
                      <ThemedText key={`${meal.id}-${item}`} type="caption">
                        • {item}
                      </ThemedText>
                    ))}
                  </View>
                ) : (
                  <ThemedText type="caption">{`${formatWithUnit(meal.amount, amountUnit, targetTagParam)} ${targetLabel.toLowerCase()}`}</ThemedText>
                )}
              </View>
            </Collapsible>
          </View>
        ))}
      </View>
    </View>
  );
};

const PeriodNavigationSection = ({
  colors,
  t,
  periodLabel,
  canGoForward,
  previousAccessibilityLabel,
  nextAccessibilityLabel,
  onPrevious,
  onNext,
}: {
  colors: any;
  t: (key: string) => string;
  periodLabel: string;
  canGoForward: boolean;
  previousAccessibilityLabel: string;
  nextAccessibilityLabel: string;
  onPrevious: () => void;
  onNext: () => void;
}) => (
  <View style={[styles.dateSection, { borderColor: colors.borderLight ?? colors.border }]}>
    <ThemedText type="defaultSemiBold">{t('journal:tip-target-details.date.title')}</ThemedText>
    <View style={styles.dateNavRow}>
      <TouchableOpacity onPress={onPrevious} accessibilityRole="button" accessibilityLabel={previousAccessibilityLabel}>
        <IconSymbol name="chevron.left" size={32} color={colors.primary} />
      </TouchableOpacity>
      <ThemedText type="default">{periodLabel}</ThemedText>
      <TouchableOpacity onPress={onNext} disabled={!canGoForward} accessibilityRole="button" accessibilityLabel={nextAccessibilityLabel}>
        <IconSymbol name="chevron.right" size={32} color={canGoForward ? colors.primary : colors.textMuted} />
      </TouchableOpacity>
    </View>
  </View>
);

const IntakeDetailsSection = ({
  colors,
  t,
  hasData,
  totalActual,
  foodActual,
  supplementActual,
  targetAmount,
  amountUnit,
  targetTagParam,
  noDataText,
}: {
  colors: any;
  t: (key: string) => string;
  hasData: boolean;
  totalActual: number;
  foodActual: number;
  supplementActual: number;
  targetAmount: number;
  amountUnit: string;
  targetTagParam: string;
  noDataText: string;
}) => (
  <View style={[styles.detailsSection, { borderColor: colors.borderLight ?? colors.border }]}>
    <ThemedText type="title3" style={styles.detailsHeading}>
      {t('journal:tip-target-details.details.title')}
    </ThemedText>
    {hasData ? (
      <>
        <View style={styles.detailRow}>
          <ThemedText type="default">{t('journal:tip-target-details.details.totalIntake')}</ThemedText>
          <ThemedText type="defaultSemiBold">{formatWithUnit(totalActual, amountUnit, targetTagParam)}</ThemedText>
        </View>
        <View style={styles.detailRow}>
          <ThemedText type="default">{t('journal:tip-target-details.details.fromFood')}</ThemedText>
          <ThemedText type="defaultSemiBold">{formatWithUnit(foodActual, amountUnit, targetTagParam)}</ThemedText>
        </View>
        <View style={styles.detailRow}>
          <ThemedText type="default">{t('journal:tip-target-details.details.fromSupplements')}</ThemedText>
          <ThemedText type="defaultSemiBold">{formatWithUnit(supplementActual, amountUnit, targetTagParam)}</ThemedText>
        </View>
      </>
    ) : (
      <ThemedText type="caption" style={{ color: colors.textMuted }}>
        {noDataText}
      </ThemedText>
    )}
    <View style={styles.detailRow}>
      <ThemedText type="default">{t('journal:tip-target-details.details.goal')}</ThemedText>
      <ThemedText type="defaultSemiBold">{formatWithUnit(targetAmount, amountUnit, targetTagParam)}</ThemedText>
    </View>
  </View>
);

const getCanGoForward = (
  isWeeklyTarget: boolean,
  selectedDateKey: string,
  today: string,
  selectedWeekStartKey: string,
  currentWeekStartKey: string
): boolean => {
  if (isWeeklyTarget) {
    return selectedWeekStartKey < currentWeekStartKey;
  }

  return selectedDateKey < today;
};

const getPeriodPresentation = ({
  isWeeklyTarget,
  selectedDateKey,
  selectedWeekStartKey,
  selectedWeekEndKey,
  language,
  t,
}: {
  isWeeklyTarget: boolean;
  selectedDateKey: string;
  selectedWeekStartKey: string;
  selectedWeekEndKey: string;
  language: string;
  t: (key: string) => string;
}) => {
  if (isWeeklyTarget) {
    return {
      periodLabel: formatMonthDayRange(fromDateKey(selectedWeekStartKey), fromDateKey(selectedWeekEndKey), language),
      previousPeriodLabel: t('journal:tip-target-details.date.previousWeek'),
      nextPeriodLabel: t('journal:tip-target-details.date.nextWeek'),
      noDataText: t('journal:tip-target-details.details.noDataForWeek'),
      noContributingMealsText: t('journal:tip-target-details.meals.noneContributedWeek'),
    };
  }

  return {
    periodLabel: formatDateLabel(selectedDateKey, language),
    previousPeriodLabel: t('journal:tip-target-details.date.previousDay'),
    nextPeriodLabel: t('journal:tip-target-details.date.nextDay'),
    noDataText: t('journal:tip-target-details.details.noDataForDay'),
    noContributingMealsText: t('journal:tip-target-details.meals.noneContributed'),
  };
};

const getRouteString = (value: string | string[] | undefined, fallback = ''): string => (Array.isArray(value) ? value[0] : value) ?? fallback;

export default function TipTargetDetailsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const sheetDesign = useBottomSheetDesign();
  const { t, i18n } = useTranslation();
  const supplementMap = useSupplementMap();
  const foodAmountBottomSheetRef = useRef<ProductAmountBottomSheetRef>(null);
  const medalInfoBottomSheetRef = useRef<BottomSheetModal | null>(null);
  const { dailyNutritionTracking, takenDates, weeklyNutritionTracking, nutritionCompletions: nutritionXpClaims, userProfile } = useStorage();
  const params = useLocalSearchParams<{
    tipId?: string;
    tipTitle?: string;
    targetLabel?: string;
    targetTag?: string;
    foodActual?: string;
    supplementActual?: string;
    targetAmount?: string;
    targetUnit?: string;
    targetPeriod?: string;
    dateKey?: string;
    targetSupplementIds?: string;
  }>();

  const tipId = params.tipId ?? '';
  const tipMeta = tips.find(candidate => candidate.id === tipId);
  const targetTagParam = getRouteString(params.targetTag);
  const targetSupplementIds = useMemo(() => new Set(parseCommaSeparated(params.targetSupplementIds)), [params.targetSupplementIds]);
  const listedSupplements = (tipMeta?.supplements ?? [])
    .filter(reference => (targetSupplementIds.size > 0 ? targetSupplementIds.has(reference.id) : true))
    .map(reference => supplementMap.get(reference.id))
    .filter((supplement): supplement is NonNullable<typeof supplement> => Boolean(supplement));
  const nutritionFoodItems = useMemo(() => {
    if (!tipMeta?.nutritionFoods?.length || !tipMeta.id) {
      return [];
    }

    const matchingFoods = isFoodNutrientTag(targetTagParam) ? tipMeta.nutritionFoods.filter(food => food.nutrientTags?.includes(targetTagParam)) : [];
    const foodsToRender = matchingFoods.length > 0 ? matchingFoods : tipMeta.nutritionFoods;

    return foodsToRender.map(food => {
      const itemKey = food.key;
      const detailKey = food.detailsKey ?? itemKey;
      const name = t(`tips:${tipMeta.id}.nutritionFoods.items.${itemKey}.name`, {
        defaultValue: t(`food:foods.${itemKey}.name`, { defaultValue: itemKey }),
      });
      const details = t(`tips:${tipMeta.id}.nutritionFoods.items.${detailKey}.details`, {
        defaultValue: '',
      });
      return {
        key: `${itemKey}:${detailKey}`,
        foodKey: itemKey,
        drinkType: food.drinkType,
        name,
        details,
      };
    });
  }, [t, tipMeta?.id, tipMeta?.nutritionFoods, targetTagParam]);
  const tipTitle = params.tipTitle ?? tipId;
  const targetLabel = params.targetLabel ?? '';
  const targetPeriod = getRouteString(params.targetPeriod, 'daily');
  const isWeeklyTarget = targetPeriod === 'weekly';
  const today = toDateKey(new Date());
  const initialDateKey = params.dateKey && params.dateKey.length > 0 ? params.dateKey : today;
  const [selectedDateKey, setSelectedDateKey] = useState(initialDateKey);
  const selectedWeekBounds = useMemo(() => getWeekBoundsFromDateKey(selectedDateKey), [selectedDateKey]);
  const currentWeekStartKey = useMemo(() => getWeekBoundsFromDateKey(today).weekStartKey, [today]);
  const canGoForward = getCanGoForward(isWeeklyTarget, selectedDateKey, today, selectedWeekBounds.weekStartKey, currentWeekStartKey);
  const targetUnit = parseTargetUnit(params.targetUnit) ?? 'mg';
  const completion = getNutritionCompletion(nutritionXpClaims, tipId, isWeeklyTarget ? 'weekly' : 'daily', selectedDateKey);
  const completedTarget = completion?.targets?.find(target => target.tag === targetTagParam && target.unit === targetUnit);
  const currentTarget = tipMeta
    ? normalizeNutritionTargets(tipMeta, userProfile?.weightKg, getTipProteinGoal(tipMeta, userProfile), getTipMacroGoals(tipMeta, userProfile)).find(
        target => target.trackingKey === targetTagParam && target.unit === targetUnit
      )
    : undefined;
  const targetAmount = completedTarget?.amount ?? currentTarget?.amount ?? parseNumber(params.targetAmount);
  const selectedDateKeys = useMemo(
    () => (isWeeklyTarget ? getDateKeysInRange(selectedWeekBounds.weekStartKey, selectedWeekBounds.weekEndKey) : [selectedDateKey]),
    [isWeeklyTarget, selectedDateKey, selectedWeekBounds.weekEndKey, selectedWeekBounds.weekStartKey]
  );
  const selectedTrackingValue = useMemo(() => {
    const contributions = (weeklyNutritionTracking[selectedWeekBounds.weekStartKey] ?? []).filter(item => isWeeklyTarget || item.date === selectedDateKey);

    if (isWeeklyTarget && dailyGramsForWeeklyGoal[targetTagParam]) {
      return aggregateWeeklyNutritionTracking(weeklyNutritionTracking, selectedWeekBounds.weekStartKey)[targetTagParam];
    }
    return aggregateTrackingValue(contributions, targetTagParam);
  }, [isWeeklyTarget, weeklyNutritionTracking, selectedWeekBounds.weekStartKey, selectedDateKey, targetTagParam]);

  const { foodAmount, supplementAmount } = useMemo(() => {
    if (!isWeeklyTarget && currentTarget && isNutrientTargetTag(currentTarget.trackingKey) && currentTarget.trackingKey !== 'caffeine') {
      const { foodActual, supplementActual } = resolveDailyNutritionTargetDetails({
        target: currentTarget,
        dateKey: selectedDateKey,
        dailyNutritionTracking,
        takenDates,
      });
      return { foodAmount: foodActual, supplementAmount: supplementActual };
    }

    const mealSummaries = selectedDateKeys.map(dateKey => dailyNutritionTracking[dateKey]);

    const supplementsForPeriod = selectedDateKeys.flatMap(dateKey => {
      const supplementsForDay = takenDates[dateKey] ?? [];

      const componentSupplements = supplementsForDay.flatMap(supplement => (supplement.components?.length ? supplement.components : [supplement]));

      return targetSupplementIds.size > 0 ? componentSupplements.filter(supplement => targetSupplementIds.has(supplement.id)) : componentSupplements;
    });

    return calculateIntakeForTarget(targetTagParam, targetUnit, mealSummaries, supplementsForPeriod, selectedTrackingValue);
  }, [
    currentTarget,
    isWeeklyTarget,
    selectedDateKey,
    selectedDateKeys,
    dailyNutritionTracking,
    takenDates,
    targetTagParam,
    targetUnit,
    targetSupplementIds,
    selectedTrackingValue,
  ]);

  const supplementActual = completedTarget ? (completedTarget.supplementActual ?? 0) : supplementAmount;
  const foodActual = completedTarget ? (completedTarget.foodActual ?? Math.max(0, completedTarget.actual - supplementActual)) : foodAmount;
  const totalActual = foodActual + supplementActual;
  const contributingMeals = useMemo(() => {
    if (targetUnit === 'items' || targetUnit === 'count' || targetUnit === 'plants') {
      const contributions = (weeklyNutritionTracking[selectedWeekBounds.weekStartKey] ?? []).filter(
        item => isWeeklyTarget || selectedDateKeys.includes(item.date)
      );

      return contributions
        .map((contribution): ContributingNutritionEntry | null => {
          const trackingValue = contribution.signals[targetTagParam];

          if (trackingValue === undefined) {
            return null;
          }

          const amount = typeof trackingValue === 'number' ? trackingValue : trackingValue.length;

          if (amount <= 0) {
            return null;
          }

          const nutritionEntry = dailyNutritionTracking[contribution.date]?.entries.find(entry => entry.id === contribution.nutritionEntryId);

          if (!nutritionEntry) {
            return null;
          }

          const trackedItems = Array.isArray(trackingValue) ? trackingValue.map(item => item.local || item.en) : undefined;

          return {
            id: contribution.nutritionEntryId,
            dateKey: contribution.date,
            name: nutritionEntry.name?.trim() || t('journal:nutritionLogger.unnamedEntry'),
            amount,
            trackedItems,
          };
        })
        .filter((entry): entry is ContributingNutritionEntry => entry !== null)
        .sort((left, right) => right.amount - left.amount);
    }

    if (!isEntryTargetTag(targetTagParam)) return [];
    return selectedDateKeys
      .flatMap(dateKey => {
        const entries = dailyNutritionTracking[dateKey]?.entries ?? [];

        return getContributingNutritionEntriesForTarget(entries, dateKey, targetTagParam, targetUnit, t);
      })
      .sort((left, right) => right.amount - left.amount);
  }, [dailyNutritionTracking, isWeeklyTarget, selectedDateKeys, selectedWeekBounds.weekStartKey, t, targetTagParam, targetUnit, weeklyNutritionTracking]);

  const hasData = foodActual + supplementActual > 0;

  const split = useMemo(() => {
    const fromFood = foodActual;
    const fromSupplement = supplementActual;
    const total = fromFood + fromSupplement;

    if (total <= 0) {
      return { fromFood: 0, fromSupplement: 0 };
    }

    const normalizedFood = Math.round((fromFood / total) * 100);
    return {
      fromFood: normalizedFood,
      fromSupplement: 100 - normalizedFood,
    };
  }, [foodActual, supplementActual]);

  const goalProgress = useMemo(() => {
    if (targetAmount <= 0) {
      return {
        percent: 0,
        filledFraction: 0,
        foodShare: 0,
        supplementShare: 0,
      };
    }

    const total = foodActual + supplementActual;
    const rawPercent = (total / targetAmount) * 100;
    const clampedPercent = Math.max(0, Math.min(rawPercent, 100));
    const foodShare = total > 0 ? foodActual / total : 0;
    const supplementShare = total > 0 ? supplementActual / total : 0;

    return {
      percent: Math.round(rawPercent),
      filledFraction: clampedPercent / 100,
      foodShare,
      supplementShare,
    };
  }, [targetAmount, foodActual, supplementActual]);

  const medalType = useMemo(() => {
    if (!hasData) return null;
    return getNutritionTargetMedalType({
      actual: totalActual,
      targetAmount,
      foodActual,
      unit: targetUnit,
    });
  }, [hasData, totalActual, targetAmount, foodActual, targetUnit]);
  const medalEmoji = getNutritionTargetMedalEmoji(medalType);
  const medalInfoSnapPoints = useMemo(() => ['42%', '62%'], []);
  const medalLabelKey = medalType
    ? {
        gold: 'journal:tip-target-details.medal.goldLabel',
        silver: 'journal:tip-target-details.medal.silverLabel',
        bronze: 'journal:tip-target-details.medal.bronzeLabel',
      }[medalType]
    : null;
  const medalAccessibilityLabel = medalLabelKey
    ? `${t(medalLabelKey)}. ${t('journal:tip-target-details.medal.infoButton')}`
    : `${t('journal:tip-target-details.medal.none')}. ${t('journal:tip-target-details.medal.infoButton')}`;

  const amountUnit = targetUnit;
  const { periodLabel, previousPeriodLabel, nextPeriodLabel, noDataText, noContributingMealsText } = getPeriodPresentation({
    isWeeklyTarget,
    selectedDateKey,
    selectedWeekStartKey: selectedWeekBounds.weekStartKey,
    selectedWeekEndKey: selectedWeekBounds.weekEndKey,
    language: i18n.language,
    t,
  });

  const iconName = getTipTargetIconName(tipId) ?? 'target';

  const size = 168;
  const strokeWidth = 18;
  const radius = (size - strokeWidth) / 2;
  const center = size / 2;
  const circumference = 2 * Math.PI * radius;

  const filledLength = goalProgress.filledFraction * circumference;
  const foodLength = goalProgress.foodShare * filledLength;
  const supplementLength = goalProgress.supplementShare * filledLength;
  const topStartOffset = -circumference / 4;

  const trackColor = colors.overlayLight ?? colors.border;
  const foodColor = colors.accentColor ?? colors.primary;
  const supplementColor = colors.goldSoft ?? colors.primary;
  const todaySelectedFoodSource = React.useCallback(
    (foodSourceKey: string) => {
      router.push({
        pathname: '/(tabs)/journal',
        params: {
          selectedDate: selectedDateKey,
          openTab: 'meal',
          foodSource: foodSourceKey,
          tipId,
        },
      });
    },
    [router, selectedDateKey, tipId]
  );

  const handleOpenFoodSheet = React.useCallback((foodKey: FoodKey, foodName: string, details: string) => {
    foodAmountBottomSheetRef.current?.present(getFoodProduct(foodKey, foodName), details);
  }, []);

  const handleFoodSaved = React.useCallback(() => {
    router.push({
      pathname: '/(tabs)/journal',
      params: {
        selectedDate: selectedDateKey,
        openTab: 'meal',
        tipId,
        focusTipId: tipId,
        focusRequestId: String(Date.now()),
      },
    });
  }, [router, selectedDateKey, tipId]);
  const handleSaveFood = useSaveNutritionProduct({ selectedDate: selectedDateKey, onFoodSaved: handleFoodSaved });

  const handleOpenMedalInfo = React.useCallback(() => {
    medalInfoBottomSheetRef.current?.present();
  }, []);

  return (
    <Container background="default" showBackButton onBackPress={() => router.back()}>
      <View style={styles.content}>
        <View style={styles.topRow}>
          <View style={[styles.iconCircle, { backgroundColor: colors.accentWeak }]}>
            <IconSymbol name={iconName} size={24} color={colors.primary} />
          </View>
          <View style={styles.topTextBlock}>
            <ThemedText type="title3" style={styles.titleText}>
              {tipTitle}
            </ThemedText>
            {!!targetLabel && (
              <ThemedText type="caption" style={{ color: colors.textMuted }}>
                {targetLabel}
              </ThemedText>
            )}
            <TouchableOpacity
              onPress={handleOpenMedalInfo}
              activeOpacity={0.8}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessibilityRole="button"
              accessibilityLabel={medalAccessibilityLabel}
              style={[styles.medalButton, { backgroundColor: colors.secondaryBackground, borderColor: colors.borderLight ?? colors.border }]}
            >
              {medalType ? (
                <ThemedText type="default" style={{ color: medalType === 'gold' ? colors.primary : colors.textMuted }}>
                  {medalEmoji}
                </ThemedText>
              ) : (
                <ThemedText type="default" style={{ color: colors.textMuted }}>
                  {t('journal:tip-target-details.medal.none')}
                </ThemedText>
              )}
              <IconSymbol name="chevron.right" size={14} color={colors.textMuted} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.chartRow}>
          <View style={styles.chartWrap}>
            <Svg width={size} height={size}>
              <Circle cx={center} cy={center} r={radius} stroke={trackColor} strokeWidth={strokeWidth} fill="none" />
              {filledLength > 0 && (
                <>
                  <Circle
                    cx={center}
                    cy={center}
                    r={radius}
                    stroke={foodColor}
                    strokeWidth={strokeWidth}
                    strokeLinecap="round"
                    strokeDasharray={`${foodLength} ${Math.max(circumference - foodLength, 0.001)}`}
                    strokeDashoffset={topStartOffset}
                    fill="none"
                  />
                  {supplementLength > 0 && (
                    <Circle
                      cx={center}
                      cy={center}
                      r={radius}
                      stroke={supplementColor}
                      strokeWidth={strokeWidth}
                      strokeLinecap="round"
                      strokeDasharray={`${supplementLength} ${Math.max(circumference - supplementLength, 0.001)}`}
                      strokeDashoffset={topStartOffset - foodLength}
                      fill="none"
                    />
                  )}
                </>
              )}
            </Svg>
            <View style={styles.chartCenterText}>
              <ThemedText type="title2" style={styles.centerPercent}>
                {`${goalProgress.percent}%`}
              </ThemedText>
              <ThemedText type="caption" style={{ color: colors.textMuted }}>
                {`${formatWithUnit(totalActual, amountUnit, targetTagParam)}/${formatWithUnit(targetAmount, amountUnit, targetTagParam)}`}
              </ThemedText>
            </View>
          </View>

          <View style={styles.breakdownBlock}>
            {hasData ? (
              <>
                <ThemedText type="defaultSemiBold" style={{ color: foodColor }}>
                  {t('journal:tip-target-details.breakdown.viaFood', { percent: split.fromFood })}
                </ThemedText>
                {isSupplementEligibleUnit(targetUnit) && (
                  <ThemedText type="defaultSemiBold" style={{ color: supplementColor }}>
                    {t('journal:tip-target-details.breakdown.viaSupplement', { percent: split.fromSupplement })}
                  </ThemedText>
                )}
              </>
            ) : (
              <ThemedText type="defaultSemiBold" style={{ color: colors.textMuted }}>
                {t('journal:tip-target-details.noData')}
              </ThemedText>
            )}
          </View>
        </View>

        <PeriodNavigationSection
          colors={colors}
          t={t}
          periodLabel={periodLabel}
          canGoForward={canGoForward}
          previousAccessibilityLabel={previousPeriodLabel}
          nextAccessibilityLabel={nextPeriodLabel}
          onPrevious={() => setSelectedDateKey(prev => addDays(prev, isWeeklyTarget ? -7 : -1))}
          onNext={() => {
            if (canGoForward) {
              setSelectedDateKey(prev => addDays(prev, isWeeklyTarget ? 7 : 1));
            }
          }}
        />

        <IntakeDetailsSection
          colors={colors}
          t={t}
          hasData={hasData}
          totalActual={totalActual}
          foodActual={foodActual}
          supplementActual={supplementActual}
          targetAmount={targetAmount}
          amountUnit={amountUnit}
          targetTagParam={targetTagParam}
          noDataText={noDataText}
        />

        <ContributingMealsSection
          colors={colors}
          t={t}
          contributingMeals={contributingMeals}
          amountUnit={dailyGramsForWeeklyGoal[targetTagParam] ? 'g' : amountUnit}
          targetTagParam={targetTagParam}
          targetLabel={targetLabel}
          emptyText={noContributingMealsText}
          language={i18n.language}
        />

        <View style={[styles.supplementSection, { borderColor: colors.borderLight ?? colors.border }]}>
          <ThemedText type="title3" style={styles.supplementHeading}>
            {t('journal:tip-target-details.supplements.title')}
          </ThemedText>
          {listedSupplements.length > 0 ? (
            <View style={styles.supplementList}>
              {listedSupplements.map(supplement => (
                <View key={supplement.id} style={styles.supplementRow}>
                  <View style={styles.supplementInfoRow}>
                    <IconSymbol name="pill" size={16} color={colors.textLight} />
                    <ThemedText type="default" style={[styles.supplementText]}>
                      {`${supplement.name} (${supplement.quantity} ${supplement.unit})`}
                    </ThemedText>
                  </View>
                  <DiscreetButton
                    title={t('general.add')}
                    onPress={() => {
                      router.push({
                        pathname: '/(tabs)/journal',
                        params: {
                          selectedDate: selectedDateKey,
                          openTab: 'supplements',
                          supplementId: supplement.id,
                        },
                      });
                    }}
                  />
                </View>
              ))}
            </View>
          ) : (
            <ThemedText type="caption" style={{ color: colors.textMuted }}>
              {t('journal:tip-target-details.supplements.noneListed')}
            </ThemedText>
          )}
        </View>

        <View style={[styles.foodSourceSection, { borderColor: colors.borderLight ?? colors.border }]}>
          <ThemedText type="title3" style={styles.supplementHeading}>
            {t('journal:tip-target-details.foodSources.title')}
          </ThemedText>
          {nutritionFoodItems.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.foodSourceScrollContent}>
              {nutritionFoodItems.map(({ key, foodKey, drinkType, name, details }) => {
                const foodSourceKey = foodKey;
                const foodProfile = isFoodProfileKey(foodSourceKey) ? FOOD_NUTRIENT_PROFILES[foodSourceKey] : null;
                const foodImage: ImageSourcePropType | undefined = isFoodProfileKey(foodSourceKey)
                  ? (FOOD_IMAGES[foodSourceKey] as ImageSourcePropType | undefined)
                  : undefined;
                const sourceImage = drinkType ? getDrinkImage(drinkType) : foodImage;
                const servingSizes: FoodServing[] = foodProfile?.defaultServings ?? [];
                return (
                  <Pressable
                    key={key}
                    onPress={() => {
                      if (drinkType) {
                        foodAmountBottomSheetRef.current?.present(getDrinkProduct(drinkType, name), details);
                      } else if (servingSizes.length > 0 && isFoodProfileKey(foodSourceKey)) {
                        handleOpenFoodSheet(foodSourceKey, name, details);
                      } else {
                        todaySelectedFoodSource(foodSourceKey);
                      }
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={t('journal:tip-target-details.foodSources.addSource', { name })}
                    style={({ pressed }) => [
                      styles.foodSourceCard,
                      {
                        borderColor: colors.borderLight ?? colors.border,
                        opacity: pressed ? 0.7 : 1,
                      },
                    ]}
                  >
                    {!!sourceImage && <Image source={sourceImage} style={styles.foodSourceImage} resizeMode="cover" />}
                    <View style={styles.foodSourceTextBlock}>
                      <ThemedText type="defaultSemiBold" numberOfLines={2}>
                        {name}
                      </ThemedText>
                    </View>
                    <View
                      style={[
                        styles.foodSourceAddButton,
                        {
                          backgroundColor: colors.accentVeryWeak,
                        },
                      ]}
                    >
                      <ThemedText type="defaultSemiBold" style={{ color: colors.primary }}>
                        +
                      </ThemedText>
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>
          ) : (
            <ThemedText type="caption" style={{ color: colors.textMuted }}>
              {t('journal:tip-target-details.foodSources.noneListed')}
            </ThemedText>
          )}
        </View>

        <ProductAmountBottomSheet ref={foodAmountBottomSheetRef} onSave={handleSaveFood} focusedNutrient={targetTagParam} />

        <BottomSheetModal
          ref={medalInfoBottomSheetRef}
          snapPoints={medalInfoSnapPoints}
          enablePanDownToClose
          animateOnMount
          backgroundStyle={sheetDesign.backgroundStyle}
          handleComponent={sheetDesign.handleComponent}
        >
          <BottomSheetScrollView
            style={styles.medalInfoScroll}
            contentContainerStyle={styles.medalInfoContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <ThemedText type="title3">{t('journal:tip-target-details.medal.infoTitle')}</ThemedText>
            <ThemedText type="caption" style={{ color: colors.textMuted }}>
              {t('journal:tip-target-details.medal.infoIntro')}
            </ThemedText>

            <View style={styles.medalInfoList}>
              <View style={styles.medalInfoRow}>
                <ThemedText type="defaultSemiBold">{t('journal:tip-target-details.medal.goldRule.title')}</ThemedText>
                <ThemedText type="caption" style={{ color: colors.textMuted }}>
                  {t('journal:tip-target-details.medal.goldRule.body')}
                </ThemedText>
              </View>
              <View style={styles.medalInfoRow}>
                <ThemedText type="defaultSemiBold">{t('journal:tip-target-details.medal.silverRule.title')}</ThemedText>
                <ThemedText type="caption" style={{ color: colors.textMuted }}>
                  {t('journal:tip-target-details.medal.silverRule.body')}
                </ThemedText>
              </View>
              <View style={styles.medalInfoRow}>
                <ThemedText type="defaultSemiBold">{t('journal:tip-target-details.medal.bronzeRule.title')}</ThemedText>
                <ThemedText type="caption" style={{ color: colors.textMuted }}>
                  {t('journal:tip-target-details.medal.bronzeRule.body')}
                </ThemedText>
              </View>
            </View>

            <View style={[styles.medalInfoNote, { backgroundColor: colors.accentVeryWeak ?? colors.cardBackground }]}>
              <ThemedText type="defaultSemiBold">{t('journal:tip-target-details.medal.discreteRule.title')}</ThemedText>
              <ThemedText type="caption" style={{ color: colors.textMuted }}>
                {t('journal:tip-target-details.medal.discreteRule.body')}
              </ThemedText>
            </View>
          </BottomSheetScrollView>
        </BottomSheetModal>
      </View>
    </Container>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 24,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTextBlock: {
    flex: 1,
    gap: 2,
  },
  medalButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    alignSelf: 'flex-start',
    minHeight: 36,
    minWidth: 150,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderRadius: 999,
  },
  titleText: {
    marginBottom: 0,
  },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  chartWrap: {
    width: 176,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chartCenterText: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerPercent: {
    marginBottom: 0,
  },
  breakdownBlock: {
    flex: 1,
    gap: 8,
  },
  supplementSection: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 12,
  },
  mealsSection: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 12,
  },
  foodSourceSection: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 12,
  },
  dateSection: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  dateNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  detailsSection: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  detailsHeading: {
    marginBottom: 2,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  supplementHeading: {
    marginBottom: 0,
  },
  supplementList: {
    gap: 6,
  },
  mealsList: {
    gap: 8,
  },
  mealContributionCard: {
    borderRadius: 10,
  },
  mealContributionAmount: {
    marginLeft: 'auto',
  },
  mealContributionDetails: {
    gap: 8,
  },
  mealContributionItems: {
    gap: 4,
  },
  supplementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  supplementText: {
    flex: 1,
  },
  supplementInfoRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  foodSourceScrollContent: {
    gap: 10,
    paddingVertical: 2,
    paddingRight: 4,
  },
  foodSourceCard: {
    width: 110,
    borderWidth: 1,
    borderRadius: 14,
    paddingBottom: 8,
    gap: 2,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  foodSourceTextBlock: {
    gap: 1,
  },
  foodSourceAddButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  foodSourceImage: {
    width: 80,
    height: 80,
  },
  medalInfoScroll: {
    flex: 1,
  },
  medalInfoContent: {
    paddingHorizontal: 20,
    paddingBottom: 28,
    gap: 14,
  },
  medalInfoList: {
    gap: 12,
  },
  medalInfoRow: {
    gap: 4,
  },
  medalInfoNote: {
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
});
