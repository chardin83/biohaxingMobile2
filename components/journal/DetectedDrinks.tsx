import { useTheme } from 'expo-router/react-navigation';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { getDrinkImage, getDrinkNutritionData } from '@/locales/drinkCatalog';
import { isAlcohol } from '@/services/gptServices';
import type { ReviewDrink } from '@/types/nutrition/nutritionAnalysis';

import NutritionBreakdown from '../NutritionBreakdown';
import { ThemedText } from '../ThemedText';
import AddButton from '../ui/AddButton';
import { Card } from '../ui/Card';
import { IconSymbol } from '../ui/IconSymbol';

export function DetectedDrinks({
  drinks,
  onToggleDrink,
  allowCatalogToggle = false,
}: Readonly<{
  drinks: readonly ReviewDrink[];
  onToggleDrink?: (index: number) => void;
  allowCatalogToggle?: boolean;
}>) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [expandedDrinks, setExpandedDrinks] = useState<Record<number, boolean>>({});
  if (!drinks.length) return null;

  return (
    <View style={styles.section}>
      <ThemedText type="title3">{t('journal:nutritionLogger.detectedDrinksTitle', { st: `${drinks.length}` })}</ThemedText>
      {drinks.map((drink, index) => {
        const drinkImage = getDrinkImage(drink.type);

        return (
          <Card key={`${drink.type}-${drink.name}-${index}`} style={styles.detectedDrinkCard}>
            <View style={styles.detectedDrinkHeader}>
              <Image source={drinkImage} style={styles.detectedDrinkImage} resizeMode="contain" />
              <View style={styles.detectedDrinkInfo}>
                <ThemedText type="defaultSemiBold">{drink.name}</ThemedText>
                <ThemedText type="caption" style={{ color: colors.textMuted }}>
                  {[
                    drink.amountMl ? `${Math.round(drink.amountMl)} ml` : null,
                    drink.sugarFree === true ? t('journal:nutritionLogger.sugarFree') : null,
                    drink.caffeinated === true ? t('journal:nutritionLogger.caffeine') : null,
                    isAlcohol(drink.type) ? t('journal:nutritionLogger.alcohol') : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </ThemedText>
              </View>
              {onToggleDrink && (allowCatalogToggle || !drink.catalogMatched) ? (
                <AddButton
                  allowToggle
                  added={drink.confirmed}
                  onClick={() => onToggleDrink(index)}
                  accessibilityLabel={drink.confirmed ? 'common.confirmed' : 'common.confirm'}
                />
              ) : null}
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: !!expandedDrinks[index] }}
                hitSlop={8}
                onPress={() => setExpandedDrinks(current => ({ ...current, [index]: !current[index] }))}
              >
                <IconSymbol name="chevron.right" size={32} color={colors.icon} style={expandedDrinks[index] ? styles.chevronOpen : undefined} />
              </Pressable>
            </View>
            {expandedDrinks[index] ? (
              <View style={styles.drinkNutrition}>
                <NutritionBreakdown nutrition={getDrinkNutritionData(drink.type, drink.name, drink.amountMl, drink.milkAmountMl)} keyPrefix={`drink-${index}`} />
              </View>
            ) : null}
          </Card>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 6 },
  detectedDrinkCard: { padding: 12 },
  detectedDrinkHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  chevronOpen: {
    transform: [{ rotate: '90deg' }],
  },
  drinkNutrition: {
    marginTop: 12,
  },
  detectedDrinkImage: {
    width: 64,
    height: 64,
  },
  detectedDrinkInfo: {
    flex: 1,
    gap: 2,
  },
});
