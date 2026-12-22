import { BottomSheetModal, BottomSheetScrollView } from '@gorhom/bottom-sheet';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { MealEntry } from '@/src/context/storage/nutrition/nutritionTypes';

import { MealFavoriteButton } from './journal/MealFavoriteButton';
import { ThemedText } from './ThemedText';
import { useBottomSheetDesign } from './ui/BottomSheetDesign';
import { IconSymbol } from './ui/IconSymbol';

// Types for props
export type CopyMealBottomSheetProps = {
  copyMealBottomSheetRef: React.RefObject<BottomSheetModal | null>;
  copyMealSheetSnapPoints: string[];
  bottomSheetOverlayContainer?: any;
  colors: any;
  styles: any;
  t: any;
  recentMeals: MealEntry[];
  favoriteMeals: MealEntry[];
  onToggleFavorite: (meal: MealEntry) => void;
  handleCopyMeal: (meal: MealEntry) => void;
  roundToOneDecimal: (value: number) => number;
};

const CopyMealBottomSheet: React.FC<CopyMealBottomSheetProps> = ({
  copyMealBottomSheetRef,
  copyMealSheetSnapPoints,
  bottomSheetOverlayContainer,
  colors,
  styles,
  t,
  recentMeals,
  favoriteMeals,
  onToggleFavorite,
  handleCopyMeal,
  roundToOneDecimal,
}) => {
  const [favoritesOnly, setFavoritesOnly] = React.useState(false);
  const meals = favoritesOnly ? favoriteMeals : recentMeals;
  const sheetDesign = useBottomSheetDesign();

  return (
    <BottomSheetModal
      ref={copyMealBottomSheetRef}
      snapPoints={copyMealSheetSnapPoints}
      onDismiss={() => setFavoritesOnly(false)}
      enablePanDownToClose
      animateOnMount
      containerComponent={bottomSheetOverlayContainer}
      backgroundStyle={sheetDesign.backgroundStyle}
      handleComponent={sheetDesign.handleComponent}
    >
      <BottomSheetScrollView
        style={styles.copyMealModalScroll}
        contentContainerStyle={styles.copyMealModalContent}
        showsVerticalScrollIndicator
        keyboardShouldPersistTaps="handled"
      >
        <ThemedText type="title3" style={styles.copyMealSheetTitle}>
          {t('journal:nutritionLogger.copyMealModalTitle')}
        </ThemedText>
        <View style={[sheetStyles.tabs, { backgroundColor: colors.cardBackground }]}>
          {[false, true].map(favorites => (
            <Pressable
              key={String(favorites)}
              accessibilityRole="tab"
              accessibilityState={{ selected: favoritesOnly === favorites }}
              onPress={() => setFavoritesOnly(favorites)}
              style={[sheetStyles.tab, favoritesOnly === favorites && { backgroundColor: colors.cardActive }]}
            >
              <ThemedText type="defaultSemiBold" style={{ color: favoritesOnly === favorites ? colors.primary : colors.textMuted }}>
                {favorites ? t('journal:nutritionLogger.favoriteMeals') : t('journal:nutritionLogger.recentMeals')}
              </ThemedText>
            </Pressable>
          ))}
        </View>
        {meals.length > 0 ? (
          meals.map(meal => (
            <View key={meal.id} style={[sheetStyles.row, { backgroundColor: colors.cardBackground }]}>
              <MealFavoriteButton meal={meal} onToggle={onToggleFavorite} />
              <Pressable
                style={({ pressed }) => [
                  styles.copyMealOption,
                  sheetStyles.option,
                  {
                    borderLeftWidth: pressed ? 3 : 0,
                    borderLeftColor: colors.primary,
                    backgroundColor: pressed ? colors.cardActive : colors.cardBackground,
                    paddingLeft: pressed ? 9 : 12,
                  },
                ]}
                onPress={() => handleCopyMeal(meal)}
              >
                <View style={styles.copyMealStatsRow}>
                  <ThemedText type="defaultSemiBold" style={styles.copyMealOptionName} numberOfLines={1}>
                    {meal.name}
                  </ThemedText>
                  <View style={styles.copyMealStatsGroup}>
                    <View style={styles.copyMealStatItem}>
                      <IconSymbol name="flame" size={14} color={colors.textLight} />
                      <ThemedText type="caption" style={[styles.copyMealStatText, { color: colors.textLight }]}>
                        {roundToOneDecimal(meal.calories ?? 0)}
                      </ThemedText>
                    </View>
                    <View style={styles.copyMealStatItem}>
                      <IconSymbol name="fiber" size={14} color={colors.textLight} />
                      <ThemedText type="caption" style={[styles.copyMealStatText, { color: colors.textLight }]}>
                        {roundToOneDecimal(meal.fiber ?? 0)}
                      </ThemedText>
                    </View>
                  </View>
                </View>
              </Pressable>
            </View>
          ))
        ) : (
          <ThemedText type="caption" style={[styles.copyMealEmptyText, { color: colors.textMuted }]}>
            {favoritesOnly ? t('journal:nutritionLogger.favoriteMealsEmpty') : t('journal:nutritionLogger.copyMealEmpty')}
          </ThemedText>
        )}
      </BottomSheetScrollView>
    </BottomSheetModal>
  );
};

export default CopyMealBottomSheet;

const sheetStyles = StyleSheet.create({
  tabs: { flexDirection: 'row', borderRadius: 12, padding: 4 },
  tab: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 9 },
  row: { flexDirection: 'row', alignItems: 'center', borderRadius: 8 },
  option: { flex: 1, minHeight: 48, justifyContent: 'center' },
});
