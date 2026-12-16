import { useTheme } from 'expo-router/react-navigation';
import { lazy, Suspense, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Collapsible } from '@/components/Collapsible';
import type { SaveCatalogFood } from '@/components/journal/CatalogSaveContext';
import { ThemedText } from '@/components/ThemedText';
import type { Tip } from '@/locales/tips';
import type { FoodKey } from '@/utils/foodProduct';
import { getMicrobiomeFoods, getMicrobiomeTips } from '@/utils/microbiomeTips';

import { IconSymbol } from './IconSymbol';
import TitleLink from './TitleLink';

// The amount sheet itself contains NutritionBreakdown. Load it only on selection.
const RelatedFoodSheet = lazy(() => Promise.resolve().then(() => require('../journal/RelatedFoodSheet') as typeof import('../journal/RelatedFoodSheet')));

type Props = Readonly<{ microbe: string; onPress: (tip: Tip) => void; onSaveFood?: SaveCatalogFood }>;

export default function MicrobiomeTipLinks({ microbe, onPress, onSaveFood }: Props) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const [selected, setSelected] = useState<{ key: FoodKey; name: string } | null>(null);
  const tips = getMicrobiomeTips(microbe);
  const foods = getMicrobiomeFoods(microbe)
    .map(food => ({ ...food, name: t(`food:foods.${food.key}.name`) }))
    .sort((a, b) => a.name.localeCompare(b.name, i18n.language));
  if (!tips.length && !foods.length) return null;

  return (
    <View key={microbe}>
      {tips.length > 0 && (
        <Collapsible
          title={`${t('journal:nutritionLogger.microbiomeRelatedTips')} · ${tips.length}`}
          leftContent={<IconSymbol name="lightbulb" size={20} color={colors.primary} />}
          initialCollapsed
          chevronPosition="right"
          titleType="title3"
        >
          {tips.map(tip => (
            <TitleLink key={tip.id} title={t(`tips:${tip.title}`)} muted onPress={() => onPress(tip)} />
          ))}
        </Collapsible>
      )}
      {foods.length > 0 && (
        <Collapsible
          title={`${t('journal:nutritionLogger.microbiomeRelatedFoods')} · ${foods.length}`}
          leftContent={<IconSymbol name="meal" size={20} color={colors.primary} />}
          contentStyle={styles.foodList}
          initialCollapsed
          chevronPosition="right"
          titleType="title3"
        >
          <ThemedText type="explainer" style={styles.foodSubtitle}>
            {t('journal:nutritionLogger.microbiomeRelatedFoodsSubtitle')}
          </ThemedText>
          {foods.map(food => (
            <TitleLink
              key={food.key}
              title={food.name}
              caption={food.limited ? t('journal:nutritionLogger.microbiomeLowEvidence') : undefined}
              muted
              compact
              onPress={() => setSelected(food)}
            />
          ))}
        </Collapsible>
      )}
      {selected && (
        <Suspense fallback={null}>
          <RelatedFoodSheet food={selected} onSave={onSaveFood} onDismiss={() => setSelected(null)} />
        </Suspense>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  foodList: { marginTop: 0 },
  foodSubtitle: { marginBottom: 10 },
});
