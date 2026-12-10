import { useTheme } from 'expo-router/react-navigation';
import React from 'react';
import { Image, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { FOOD_IMAGES } from '@/types/nutrition/foodImages';
import type { IdentifiedFood } from '@/types/nutrition/nutritionAnalysis';

import { ThemedText } from '../ThemedText';

export function IngredientList({ ingredients, style }: Readonly<{ ingredients: readonly IdentifiedFood[]; style?: StyleProp<ViewStyle> }>) {
  const { colors } = useTheme();
  return (
    <View style={[styles.list, { borderColor: colors.border }, style]}>
      {ingredients.map((food, index) => {
        const image = food.catalogFoodKey ? FOOD_IMAGES[food.catalogFoodKey] : undefined;
        return (
          <View key={`${index}-${food.name}`} style={[styles.row, { borderColor: colors.border }]}>
            {image ? <Image source={image} style={styles.foodImage} resizeMode="contain" /> : null}
            <View style={styles.name}>
              <ThemedText>{food.name}</ThemedText>
              {food.preparation ? <ThemedText type="caption" style={{ color: colors.textMuted }}>{`(${food.preparation})`}</ThemedText> : null}
            </View>
            <ThemedText type="defaultSemiBold" style={{ color: colors.accentStrong }}>{`${String(food.amount).replace('.', ',')} ${food.unit}`}</ThemedText>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 6 },

  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  foodImage: { width: 36, height: 36 },
  name: { flex: 1 },
});
