import { BottomSheetModal, BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { useTheme } from '@react-navigation/native';
import React, { forwardRef, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { IdentifiedFood, SelectedImageFile } from '@/types/nutrition/nutritionAnalysis';

import { Collapsible } from '../Collapsible';
import { useBottomSheetDesign } from '../ui/BottomSheetDesign';
import { IconSymbol } from '../ui/IconSymbol';
import Notice from '../ui/Notice';
import { ImageAnalysisScanner } from './ImageAnalysisScanner';
import { IngredientAnalysisScanner } from './IngredientAnalysisScanner';
import { IngredientList } from './IngredientList';

interface NutritionAnalysisBottomSheetProps {
  image: SelectedImageFile | null;
  ingredients?: IdentifiedFood[] | null;
  catalogIngredients?: IdentifiedFood[];
  isAnalyzing?: boolean;
}

const NutritionAnalysisBottomSheet = forwardRef<BottomSheetModal, NutritionAnalysisBottomSheetProps>(
  ({ image, ingredients = null, catalogIngredients = [], isAnalyzing = true }, ref) => {
    const { t } = useTranslation();
    const { colors } = useTheme();
    const sheetDesign = useBottomSheetDesign(colors);

    const { top } = useSafeAreaInsets();
    const [catalogExpanded, setCatalogExpanded] = useState(false);
    const snapPoints = useMemo(() => ['78%', '100%'], []);

    let scanner: React.ReactNode = null;
    if (ingredients) {
      scanner = <IngredientAnalysisScanner ingredients={ingredients} active={isAnalyzing} height={260} />;
    } else if (image) {
      scanner = <ImageAnalysisScanner source={{ uri: image.uri }} height={260} active={isAnalyzing} />;
    }

    return (
      <BottomSheetModal
        ref={ref}
        snapPoints={snapPoints}
        topInset={top}
        onDismiss={() => setCatalogExpanded(false)}
        enablePanDownToClose
        enableDynamicSizing={false}
        handleIndicatorStyle={{
          backgroundColor: colors.textMuted,
        }}
        backgroundStyle={sheetDesign.backgroundStyle}
        handleComponent={sheetDesign.handleComponent}
      >
        <BottomSheetScrollView contentContainerStyle={styles.content}>
          {scanner}

          {ingredients && catalogIngredients.length > 0 ? (
            <View style={[styles.catalog, { backgroundColor: colors.infoWeak, borderColor: colors.infoColor }]}>
              <Collapsible
                title={t('journal:nutritionLogger.catalogAnalysisTitle', { count: catalogIngredients.length })}
                subtitle={t('journal:nutritionLogger.catalogAnalysisDescription')}
                leftContent={<IconSymbol name="book" size={20} color={colors.infoColor} />}
                chevronPosition="right"
                initialCollapsed
                isOpen={catalogExpanded}
                onOpenChange={setCatalogExpanded}
                headingStyle={styles.catalogHeading}
                contentStyle={styles.catalogContent}
              >
                <View style={[styles.divider, { backgroundColor: colors.border }]} />
                <IngredientList ingredients={catalogIngredients} style={styles.catalogList} />
              </Collapsible>
            </View>
          ) : null}

          <Notice
            variant="info"
            title={t(ingredients ? 'journal:nutritionLogger.ingredientsAnalysisInProgress' : 'journal:nutritionLogger.foodIdentificationInProgress')}
            message={t('journal:nutritionLogger.analysisDoNotCloseApp')}
          />
        </BottomSheetScrollView>
      </BottomSheetModal>
    );
  }
);

NutritionAnalysisBottomSheet.displayName = 'NutritionAnalysisBottomSheet';

const styles = StyleSheet.create({
  catalog: {
    borderWidth: 1,
    borderRadius: 16,
  },
  catalogHeading: {
    padding: 16,
    alignItems: 'flex-start',
    gap: 8,
  },
  catalogContent: {
    marginTop: 0,
    marginLeft: 0,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  catalogList: {
    borderWidth: 0,
    paddingVertical: 0,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 24,
    gap: 20,
  },
});

export default NutritionAnalysisBottomSheet;
