import { useTheme } from '@react-navigation/native';
import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { COOKING_METHODS } from '@/types/nutrition/foodCatalogTypes';
import { FOOD_IMAGES } from '@/types/nutrition/foodImages';
import { FOOD_NUTRIENT_PROFILES } from '@/types/nutrition/foodProfiles';
import type { IdentifiedFood, ReviewDrink } from '@/types/nutrition/nutritionAnalysis';
import { findCatalogFoodCandidates, findCatalogFoodKey } from '@/utils/foodProduct';

import { ThemedModal } from '../ThemedModal';
import { ThemedText } from '../ThemedText';
import AppButton from '../ui/AppButton';
import { IconSymbol } from '../ui/IconSymbol';
import { CatalogIngredientsCard } from './CatalogIngredientsCard';
import { DetectedDrinks } from './DetectedDrinks';

interface Ingredient extends Omit<IdentifiedFood, 'amount'> {
  amount: string;
}

const hasIdentificationWarning = (item: Ingredient) =>
  !item.identificationReviewed && (item.identificationConfidence === 'medium' || item.identificationConfidence === 'low');

export default function FoodIdentificationModal({
  value,
  drinks = [],
  onToggleDrink,
  mealName,
  onMealNameChange,
  onChange,
  onClose,
  onConfirm,
}: Readonly<{
  value: IdentifiedFood[] | null;
  drinks?: ReviewDrink[];
  onToggleDrink?: (index: number) => void;
  mealName: string;
  onMealNameChange: (value: string) => void;
  onChange: (value: IdentifiedFood[]) => void;
  onClose: () => void;
  onConfirm: () => void;
}>) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [expanded, setExpanded] = useState<number | null>(null);
  const emittedValue = useRef<IdentifiedFood[] | null>(null);
  const key = 'journal:nutritionLogger.foodIdentification.';

  useEffect(() => {
    if (value === null) {
      emittedValue.current = null;
      setIngredients([]);
      setExpanded(null);
    } else if (value !== emittedValue.current) {
      setIngredients(value.map(food => ({ ...food, amount: String(food.amount).replace('.', ',') })));
      setExpanded(null);
      emittedValue.current = value;
    }
  }, [value]);

  const update = (next: Ingredient[]) => {
    const previousRows = new Set(ingredients);
    const reviewedRows = next.map(item => !previousRows.has(item) && hasIdentificationWarning(item)
      ? { ...item, identificationReviewed: true }
      : item);
    setIngredients(reviewedRows);
    const foods = reviewedRows.map(item => ({ ...item, amount: Number(item.amount.replace(',', '.')) }));
    emittedValue.current = foods;
    onChange(foods);
  };
  const updatePreparation = (index: number, cookingMethod: IdentifiedFood['cookingMethod'], cooledAfterCooking: IdentifiedFood['cooledAfterCooking']) => {
    const preparation = [cookingMethod ? t(key + 'cookingMethods.' + cookingMethod) : null, cooledAfterCooking ? t(key + 'cooledAfterCooking') : null]
      .filter(Boolean)
      .join(', ');
    const catalogFoodKey = cookingMethod ? findCatalogFoodKey(ingredients[index].name, cookingMethod, cooledAfterCooking === true) : undefined;
    update(ingredients.map((row, i) => (i === index ? { ...row, cookingMethod, cooledAfterCooking, preparation: preparation || null, catalogFoodKey } : row)));
  };

  const invalid =
    !mealName.trim() ||
    (ingredients.length === 0 && !drinks.some(drink => drink.confirmed)) ||
    ingredients.some(item => !item.name.trim() || !/^\d+(?:[.,]\d+)?$/.test(item.amount) || Number(item.amount.replace(',', '.')) <= 0);
  const inputStyle = [styles.input, { color: colors.text, borderColor: colors.border }];

  const groups: Record<'ai' | 'review' | 'catalog', { item: Ingredient; index: number }[]> = {
    ai: [],
    review: [],
    catalog: [],
  };
  ingredients.forEach((item, index) => {
    let group: keyof typeof groups = 'ai';
    if (item.catalogFoodKey) group = 'catalog';
    else if (item.unit === 'g' && findCatalogFoodCandidates(item.name).length) group = 'review';
    groups[group].push({ item, index });
  });

  const renderIngredient = ({ item, index }: { item: Ingredient; index: number }, position: number, review = false) => {
    const image = item.catalogFoodKey ? FOOD_IMAGES[item.catalogFoodKey] : undefined;
    const catalogName = item.catalogFoodKey ? t(`food:foods.${item.catalogFoodKey}.name`) : undefined;
    const showCatalogMatch = catalogName && catalogName.trim().toLowerCase() !== item.name.trim().toLowerCase();
    const isOpen = expanded === index;
    const availablePreparations = review
      ? Array.from(new Set(findCatalogFoodCandidates(item.name).map(foodKey => FOOD_NUTRIENT_PROFILES[foodKey].preparation)))
          .filter(Boolean)
          .map(preparation => t(key + 'cookingMethods.' + preparation))
      : [];
    return (
      <View key={index} style={position > 0 ? [styles.rowDivider, { borderColor: colors.border }] : undefined}>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: isOpen }} onPress={() => {
            if (expanded !== null && hasIdentificationWarning(ingredients[expanded])) {
              update(ingredients.map((row, i) => i === expanded ? { ...row, identificationReviewed: true } : row));
            }
            setExpanded(isOpen ? null : index);
          }} style={styles.row}>
          {image ? <Image source={image} style={styles.foodImage} resizeMode="contain" /> : null}
          <View style={styles.name}>
            <ThemedText>{item.name || t(key + 'newIngredient')}</ThemedText>
            {item.preparation ? <ThemedText type="caption" style={{ color: colors.textMuted }}>{`(${item.preparation})`}</ThemedText> : null}
            {availablePreparations.length ? (
              <View style={styles.hintRow}>
                <IconSymbol name="info" size={14} color={colors.infoColor} />
                <ThemedText type="caption" style={[styles.hintText, { color: colors.text }]}>
                  {t(key + 'availablePreparations', { preparations: availablePreparations.join(', ') })}
                </ThemedText>
              </View>
            ) : null}
            {showCatalogMatch ? (
              <View style={styles.hintRow}>
                <IconSymbol name="check" size={14} color={colors.primary} />
                <ThemedText type="caption" style={[styles.hintText, { color: colors.primary }]}>
                  {t(key + 'catalogMatch', { food: catalogName })}
                </ThemedText>
              </View>
            ) : null}
            {item.source === 'user' ? (
              <ThemedText type="caption" style={{ color: colors.textMuted }}>
                {t(key + 'fromDescription')}
              </ThemedText>
            ) : null}
            {hasIdentificationWarning(item) ? (
              <View style={styles.hintRow}>
                <IconSymbol name="warning" size={14} color={colors.warning} />
                <ThemedText type="caption" style={[styles.hintText, { color: colors.warning }]}>
                  {t(key + 'uncertain')}
                </ThemedText>
              </View>
            ) : null}
          </View>
          <ThemedText style={{ color: colors.primary }}>
            {item.amount ? `${item.amount} ${item.unit}` : t(key + (item.unit === 'ml' ? 'setMilliliters' : 'setGrams'))}
          </ThemedText>
        </Pressable>
        {isOpen && (
          <View style={styles.editor}>
            <ThemedText type="caption">{t(key + 'ingredientName')}</ThemedText>
            <TextInput
              value={item.name}
              accessibilityLabel={t(key + 'ingredientName')}
              style={inputStyle}
              onChangeText={name =>
                update(
                  ingredients.map((row, i) =>
                    i === index
                      ? { ...row, name: name.replace(/\r?\n/g, ' '), source: 'user', identificationConfidence: 'high', catalogFoodKey: undefined }
                      : row
                  )
                )
              }
            />
            {item.unit === 'g' ? (
              <>
                <ThemedText type="caption">{t(key + 'preparation')}</ThemedText>
                <View style={styles.unitRow}>
                  {[null, ...COOKING_METHODS].map(method => {
                    const selected = (item.cookingMethod ?? null) === method;
                    return (
                      <Pressable
                        key={method ?? 'unknown'}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        style={[styles.unitButton, { borderColor: selected ? colors.primary : colors.border }]}
                        onPress={() => updatePreparation(index, method, method === 'raw' ? null : (item.cooledAfterCooking ?? null))}
                      >
                        <ThemedText>{t(key + 'cookingMethods.' + (method ?? 'unknown'))}</ThemedText>
                      </Pressable>
                    );
                  })}
                </View>
                {item.cookingMethod !== 'raw' ? (
                  <>
                    <ThemedText type="caption">{t(key + 'cooledAfterCooking')}</ThemedText>
                    <View style={styles.unitRow}>
                      {([null, true, false] as const).map(cooled => {
                        const selected = (item.cooledAfterCooking ?? null) === cooled;
                        return (
                          <Pressable
                            key={String(cooled)}
                            accessibilityRole="button"
                            accessibilityState={{ selected }}
                            style={[styles.unitButton, { borderColor: selected ? colors.primary : colors.border }]}
                            onPress={() => updatePreparation(index, item.cookingMethod ?? null, cooled)}
                          >
                            <ThemedText>{t(key + 'cooling.' + String(cooled))}</ThemedText>
                          </Pressable>
                        );
                      })}
                    </View>
                  </>
                ) : null}
              </>
            ) : (
              <>
                <ThemedText type="caption">{t(key + 'preparation')}</ThemedText>
                <TextInput
                  value={item.preparation ?? ''}
                  maxLength={200}
                  accessibilityLabel={t(key + 'preparation')}
                  placeholder={t(key + 'preparationPlaceholder')}
                  placeholderTextColor={colors.textMuted}
                  style={inputStyle}
                  onChangeText={preparation =>
                    update(
                      ingredients.map((row, i) =>
                        i === index ? { ...row, preparation: preparation.replace(/\r?\n/g, ' ') || null, catalogFoodKey: undefined } : row
                      )
                    )
                  }
                />
              </>
            )}
            <View style={styles.unitRow}>
              {(['g', 'ml'] as const).map(unit => (
                <Pressable
                  key={unit}
                  accessibilityRole="button"
                  accessibilityLabel={t(key + (unit === 'ml' ? 'useMilliliters' : 'useGrams'))}
                  accessibilityState={{ selected: item.unit === unit }}
                  style={[styles.unitButton, { borderColor: item.unit === unit ? colors.primary : colors.border }]}
                  onPress={() => update(ingredients.map((row, i) => (i === index ? { ...row, unit, catalogFoodKey: undefined } : row)))}
                >
                  <ThemedText style={{ color: item.unit === unit ? colors.primary : colors.textMuted }}>{unit}</ThemedText>
                </Pressable>
              ))}
            </View>
            <ThemedText type="caption">{t(key + (item.unit === 'ml' ? 'milliliters' : 'grams'))}</ThemedText>
            <TextInput
              value={item.amount}
              keyboardType="decimal-pad"
              placeholder={t(key + 'optional')}
              placeholderTextColor={colors.textMuted}
              accessibilityLabel={t(key + (item.unit === 'ml' ? 'milliliters' : 'grams'))}
              style={inputStyle}
              onChangeText={amount => update(ingredients.map((row, i) => (i === index ? { ...row, amount } : row)))}
            />
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                update(ingredients.filter((_, i) => i !== index));
                setExpanded(null);
              }}
              style={styles.remove}
            >
              <ThemedText style={{ color: colors.error }}>{t(key + 'remove')}</ThemedText>
            </Pressable>
          </View>
        )}
      </View>
    );
  };

  return (
    <ThemedModal visible={value !== null} title={t(key + 'title')} onClose={onClose} onSave={onConfirm} onSaveDisabled={invalid} okLabel={t(key + 'confirm')}>
      <ScrollView keyboardShouldPersistTaps="handled" style={styles.scroll} contentContainerStyle={styles.content}>
        <ThemedText type="caption">{t('journal:nutritionLogger.mealNameLabel')}</ThemedText>
        <TextInput
          value={mealName}
          onChangeText={onMealNameChange}
          maxLength={200}
          accessibilityLabel={t('journal:nutritionLogger.mealNameLabel')}
          style={inputStyle}
        />
        <ThemedText>{t(key + 'description')}</ThemedText>
        {(['ai', 'review'] as const).map(group =>
          groups[group].length ? (
            <View
              key={group}
              style={[
                styles.group,
                group === 'review' ? { backgroundColor: colors.primaryVeryWeak, borderColor: colors.primary } : { borderColor: colors.border },
              ]}
            >
              <View style={styles.groupTitle}>
                <IconSymbol name={group === 'review' ? 'settings' : 'sparkles'} size={20} color={colors.primary} />
                <ThemedText type="defaultSemiBold" style={styles.groupLabel}>
                  {t(key + 'groups.' + group, { count: groups[group].length })}
                </ThemedText>
              </View>
              {groups[group].map((row, position) => renderIngredient(row, position, group === 'review'))}
            </View>
          ) : null
        )}
        {groups.catalog.length ? (
          <CatalogIngredientsCard count={groups.catalog.length}>
            {groups.catalog.map((row, position) => renderIngredient(row, position))}
          </CatalogIngredientsCard>
        ) : null}
        {value !== null ? <DetectedDrinks drinks={drinks} onToggleDrink={onToggleDrink} allowCatalogToggle /> : null}
        <AppButton
          title={t(key + 'add')}
          variant="secondary"
          onPress={() => {
            update([...ingredients, { name: '', amount: '', unit: 'g', source: 'user', identificationConfidence: 'high' }]);
            setExpanded(ingredients.length);
          }}
        />
      </ScrollView>
    </ThemedModal>
  );
}

const styles = StyleSheet.create({
  unitRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  unitButton: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 10 },
  scroll: { maxHeight: 350, width: '100%' },
  content: { gap: 10, paddingBottom: 12 },
  group: { borderWidth: 1, borderRadius: 16 },
  groupTitle: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingTop: 14 },
  groupLabel: { flex: 1 },
  rowDivider: { borderTopWidth: StyleSheet.hairlineWidth },
  row: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12, minHeight: 52 },
  hintRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  hintText: { flexShrink: 1 },
  foodImage: { width: 36, height: 36 },
  name: { flex: 1 },
  editor: { padding: 14, paddingTop: 0, gap: 8 },
  input: { borderWidth: 1, borderRadius: 8, padding: 12, minHeight: 44 },
  remove: { paddingVertical: 10, alignSelf: 'flex-start' },
});
