import { useTheme } from 'expo-router/react-navigation';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';

import type { NutritionData } from '@/src/context/storage/nutrition/nutritionTypes';

import { Collapsible } from '../Collapsible';
import NutritionBreakdown from '../NutritionBreakdown';
import { ThemedText } from '../ThemedText';
import { Card } from '../ui/Card';
import { IconSymbol } from '../ui/IconSymbol';

export function MealNutritionCard({ nutrition, isDrink = false }: Readonly<{ nutrition: NutritionData; isDrink?: boolean }>) {
  const { colors } = useTheme();
  const { t } = useTranslation();

  return (
    <Card style={styles.card}>
      <Collapsible
        title={nutrition.name?.trim() || t('journal:nutritionLogger.unnamedMeal')}
        chevronPosition="right"
        initialCollapsed
        leftContent={<IconSymbol name={isDrink ? 'drink' : 'meal'} size={28} color={colors.textMuted} />}
        rightContent={
          <ThemedText type="caption" style={{ color: colors.textMuted }}>
            {`${Math.round(nutrition.calories)} kcal`}
          </ThemedText>
        }
      >
        <NutritionBreakdown nutrition={nutrition} keyPrefix="review" />
      </Collapsible>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: 12 },
});
