import { useTheme } from '@react-navigation/native';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import type { PendingAnalysisReview } from '@/types/nutrition/nutritionAnalysis';

import { Collapsible } from '../Collapsible';
import NutritionBreakdown from '../NutritionBreakdown';
import { ThemedModal } from '../ThemedModal';
import { ThemedText } from '../ThemedText';
import { Card } from '../ui/Card';
import { IconSymbol } from '../ui/IconSymbol';
import { DateTimeInput } from '../ui/inputs/DateTimeInput';
import { DetectedDrinks } from './DetectedDrinks';
import { IngredientList } from './IngredientList';

interface NutritionAnalysisReviewModalProps {
  visible: boolean;
  pendingReview: PendingAnalysisReview | null;
  analysisResult: string | null;
  mealTime: Date;
  onMealTimeChange: (value: Date) => void;
  isAnalyzing: boolean;
  canReAnalyze: boolean;
  onReAnalyze: () => void;
  onToggleDrink: (index: number) => void;
  onClose: () => void;
  onSave: () => void;
}

const NutritionAnalysisReviewModal: React.FC<NutritionAnalysisReviewModalProps> = ({
  visible,
  pendingReview,
  analysisResult,
  mealTime,
  onMealTimeChange,
  isAnalyzing,
  canReAnalyze,
  onReAnalyze,
  onToggleDrink,
  onClose,
  onSave,
}) => {
  const { t } = useTranslation();
  const { colors } = useTheme();

  const catalogDrinkOnly = pendingReview?.catalogDrinkOnly;
  const isDrink = catalogDrinkOnly || pendingReview?.barcodeContext?.productType === 'drink';

  return (
    <ThemedModal
      visible={visible}
      title={t('journal:nutritionLogger.analysisReviewTitle')}
      onClose={onClose}
      onSave={onSave}
      onSaveDisabled={!pendingReview?.analysis}
      okLabel={t('general.save')}
    >
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator>
        <View style={styles.mealTimeRow}>
          <ThemedText type="caption" style={{ color: colors.textMuted }}>
            {t(isDrink ? 'journal:nutritionLogger.drinkTime' : 'journal:nutritionLogger.mealTime')}
          </ThemedText>
          <DateTimeInput value={mealTime} showTime showDate={false} onChange={onMealTimeChange} />
        </View>
        {pendingReview?.statusMessage || analysisResult ? (
          <ThemedText type="defaultSemiBold" style={styles.status}>
            {pendingReview?.statusMessage ?? analysisResult}
          </ThemedText>
        ) : null}
        {pendingReview?.barcodeContext ? (
          <ThemedText type="caption" style={{ color: colors.textMuted }}>
            {t('journal:nutritionLogger.barcodeProduct.premiumAnalysisHint')}
          </ThemedText>
        ) : null}
        {pendingReview?.analyzedFoods?.length ? (
          <View style={styles.section}>
            <ThemedText type="title3">{t('journal:nutritionLogger.reviewIngredientsTitle')}</ThemedText>
            <ThemedText type="caption" style={{ color: colors.textMuted }}>
              {t('journal:nutritionLogger.reviewIngredientsDescription')}
            </ThemedText>
            <IngredientList ingredients={pendingReview.analyzedFoods} />
          </View>
        ) : null}
        {canReAnalyze && !catalogDrinkOnly ? (
          <Pressable accessibilityRole="button" onPress={onReAnalyze} disabled={isAnalyzing}>
            <ThemedText style={{ color: colors.showAllAccent, opacity: isAnalyzing ? 0.5 : 1 }}>
              {t(pendingReview?.barcodeContext ? 'journal:nutritionLogger.barcodeProduct.reanalyzePremium' : 'journal:nutritionLogger.editIngredients')}
            </ThemedText>
          </Pressable>
        ) : null}
        {pendingReview?.analysis && !catalogDrinkOnly && !pendingReview.analyzedFoods?.every(food => food.catalogFoodKey) ? (
          <View style={styles.aiLegend}>
            <IconSymbol name="sparkles" size={16} color={colors.primary} />
            <ThemedText type="caption" style={[styles.aiLegendText, { color: colors.textMuted }]}>
              {t('journal:nutritionLogger.aiUpdatedLegend')}
            </ThemedText>
          </View>
        ) : null}
        {pendingReview?.analysis && !catalogDrinkOnly ? (
          <View style={styles.section}>
            <ThemedText type="title3">
              {t(isDrink ? 'journal:nutritionLogger.detectedDrinksTitle' : 'journal:nutritionLogger.detectedfFoodTitle', { st: '1' })}
            </ThemedText>
            <Card style={[styles.detectedDrinkCard]}>
              <Collapsible
                title={pendingReview.analysis.name?.trim() || t('journal:nutritionLogger.unnamedMeal')}
                titleType="defaultSemiBold"
                chevronPosition="right"
                initialCollapsed
                leftContent={<IconSymbol name={isDrink ? 'drink' : 'meal'} size={28} color={colors.textMuted} />}
                rightContent={
                  <ThemedText type="caption" style={{ color: colors.textMuted }}>
                    {`${Math.round(pendingReview.analysis.calories)} kcal`}
                  </ThemedText>
                }
              >
                <NutritionBreakdown nutrition={pendingReview.analysis} keyPrefix="review" />
              </Collapsible>
            </Card>
          </View>
        ) : null}
        <DetectedDrinks drinks={pendingReview?.detectedDrinks ?? []} onToggleDrink={onToggleDrink} />
      </ScrollView>
    </ThemedModal>
  );
};

const styles = StyleSheet.create({
  aiLegend: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  aiLegendText: { flex: 1 },
  scroll: {
    maxHeight: 420,
    width: '100%',
  },
  content: {
    gap: 12,
    paddingBottom: 8,
  },
  mealTimeRow: {
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 0,
    marginBottom: 4,
  },
  status: {
    marginBottom: 4,
  },
  section: {
    gap: 6,
  },
  detectedDrinkCard: {
    padding: 12,
  },

});

export default NutritionAnalysisReviewModal;
