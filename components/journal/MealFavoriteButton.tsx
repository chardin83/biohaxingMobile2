import { Ionicons } from '@expo/vector-icons';
import { useTheme } from 'expo-router/react-navigation';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet } from 'react-native';

import type { MealEntry } from '@/src/context/storage/nutrition/nutritionTypes';

export function MealFavoriteButton<T extends Pick<MealEntry, 'name' | 'favorite'>>(
  { meal, onToggle, alignLeft }: Readonly<{ meal: T; onToggle: (meal: T) => void; alignLeft?: boolean }>
) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!meal.favorite }}
      accessibilityLabel={t(meal.favorite ? 'journal:nutritionLogger.removeFavorite' : 'journal:nutritionLogger.addFavorite', { name: meal.name })}
      onPress={() => onToggle(meal)}
      style={({ pressed }) => [styles.button, alignLeft && styles.leftAligned, pressed && styles.pressed]}
    >
      <Ionicons name={meal.favorite ? 'star' : 'star-outline'} size={21} color={meal.favorite ? colors.primary : colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  leftAligned: { alignItems: 'flex-start', paddingLeft: 3 },
  pressed: { opacity: 0.6 },
});
