import { BottomSheetModal, BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { useTheme } from '@react-navigation/native';
import React, { forwardRef, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { IdentifiedFood, SelectedImageFile } from '@/types/nutrition/nutritionAnalysis';

import { useBottomSheetDesign } from '../ui/BottomSheetDesign';
import Notice from '../ui/Notice';
import { CatalogIngredientsCard } from './CatalogIngredientsCard';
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
            <CatalogIngredientsCard count={catalogIngredients.length} isOpen={catalogExpanded} onOpenChange={setCatalogExpanded}>
              <IngredientList ingredients={catalogIngredients} style={styles.catalogList} />
            </CatalogIngredientsCard>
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
