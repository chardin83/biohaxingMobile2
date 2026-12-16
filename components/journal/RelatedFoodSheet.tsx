import { BottomSheetBackdrop, BottomSheetFooter, type BottomSheetFooterProps, BottomSheetModal, BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { useTheme } from 'expo-router/react-navigation';
import { type ComponentProps, useCallback, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Collapsible } from '@/components/Collapsible';
import { ThemedText } from '@/components/ThemedText';
import AppButton from '@/components/ui/AppButton';
import { useBottomSheetDesign } from '@/components/ui/BottomSheetDesign';
import { Card } from '@/components/ui/Card';
import { IconSymbol } from '@/components/ui/IconSymbol';
import { useSaveNutritionProduct } from '@/hooks/nutrition/useSaveNutritionProduct';
import { FOOD_IMAGES } from '@/types/nutrition/foodImages';
import { toDateKey } from '@/utils/dateUtils';
import { type FoodKey, getFoodProduct } from '@/utils/foodProduct';
import { getTipsForFood } from '@/utils/microbiomeTips';

import type { SaveCatalogFood } from './CatalogSaveContext';
import ProductAmountBottomSheet, { type ProductAmountBottomSheetRef } from './ProductAmountBottomSheet';
import TipTitleLink from './TipTitleLink';

type Props = Readonly<{
  food: { key: FoodKey; name: string };
  onSave?: SaveCatalogFood;
  onDismiss: () => void;
}>;

function Backdrop(props: ComponentProps<typeof BottomSheetBackdrop>) {
  return <BottomSheetBackdrop {...props} appearsOnIndex={0} disappearsOnIndex={-1} pressBehavior="close" />;
}

function FoodDetails({ food, onSave, onDismiss }: Props & { onSave: SaveCatalogFood }) {
  const sheet = useRef<BottomSheetModal>(null);
  const amount = useRef<ProductAmountBottomSheetRef>(null);
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { bottom } = useSafeAreaInsets();
  const design = useBottomSheetDesign();
  const image = FOOD_IMAGES[food.key];
  const related = getTipsForFood(food.key);

  useEffect(() => {
    sheet.current?.present();
  }, []);

  const renderFooter = useCallback((props: BottomSheetFooterProps) => (
    <BottomSheetFooter {...props}>
      <View style={[styles.footer, { backgroundColor: colors.background, paddingBottom: bottom + 12 }]}>
        <AppButton
          title={t('journal:nutritionLogger.addFoodToDiary')}
          variant="primary"
          rightIcon="chevron.right"
          rightIconAtEdge
          onPress={() => amount.current?.present(getFoodProduct(food.key, food.name))}
        />
      </View>
    </BottomSheetFooter>
  ), [bottom, colors.background, food, t]);

  return (
    <>
      <BottomSheetModal
        ref={sheet}
        stackBehavior="push"
        enableDynamicSizing
        enablePanDownToClose
        backdropComponent={Backdrop}
        footerComponent={renderFooter}
        backgroundStyle={design.backgroundStyle}
        handleComponent={design.handleComponent}
        onDismiss={onDismiss}
      >
        <BottomSheetScrollView enableFooterMarginAdjustment contentContainerStyle={styles.content}>
          <View style={styles.header}>
            {image ? <Image source={image} style={styles.image} resizeMode="contain" /> : <IconSymbol name="meal" size={56} color={colors.text} />}
            <ThemedText type="title2" accessibilityRole="header" style={styles.foodName}>{food.name}</ThemedText>
          </View>
          {related.length > 0 && (
            <Collapsible
              title={`${t('journal:nutritionLogger.microbiomeRelatedTips')} · ${related.length}`}
              titleType="title3"
              leftContent={<IconSymbol name="lightbulb" size={20} color={colors.primary} />}
              chevronPosition="right"
              contentStyle={styles.cards}
            >
              {related.map(({ tip, detailsKey }) => {
                const details = t(`tips:${detailsKey}`, { defaultValue: '' });
                return (
                  <Card key={tip.id} style={styles.card}>
                    <TipTitleLink tipId={tip.id} title={t(`tips:${tip.title}`)} style={styles.titleLink} />
                    {details ? <ThemedText type="explainer">{details}</ThemedText> : null}
                  </Card>
                );
              })}
            </Collapsible>
          )}
        </BottomSheetScrollView>
      </BottomSheetModal>
      <ProductAmountBottomSheet ref={amount} onSave={onSave} stackBehavior="push" />
    </>
  );
}

function TodaySheet(props: Props) {
  const save = useSaveNutritionProduct({ selectedDate: toDateKey(new Date()), onFoodSaved: () => undefined });
  return <FoodDetails {...props} onSave={save} />;
}

export default function RelatedFoodSheet(props: Props) {
  return props.onSave ? <FoodDetails {...props} onSave={props.onSave} /> : <TodaySheet {...props} />;
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 16 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  foodName: { flex: 1 },
  image: { width: 72, height: 72 },
  cards: { marginLeft: 0, marginTop: 4, gap: 12 },
  card: { marginVertical: 0, paddingTop: 4 },
  titleLink: { flex: 0 },
  footer: { paddingHorizontal: 20, paddingTop: 12 },
});
