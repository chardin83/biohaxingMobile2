import { BottomSheetBackdrop, BottomSheetModal, BottomSheetScrollView, useBottomSheetModal } from '@gorhom/bottom-sheet';
import { router } from 'expo-router';
import { useTheme } from 'expo-router/react-navigation';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CatalogSaveContext } from '@/components/journal/CatalogSaveContext';
import { ThemedText } from '@/components/ThemedText';
import ReferencedText from '@/components/ui/ReferencedText';
import { microbiome } from '@/locales/microbiome';
import type { Tip } from '@/locales/tips';

import { useBottomSheetDesign } from './BottomSheetDesign';
import MicrobiomeTipLinks from './MicrobiomeTipLinks';
import TipDetailsBottomSheet from './TipDetailsBottomSheet';

interface MicrobiomeDetailsBottomSheetProps {
  bacteriaId: string | null;
  areaId?: string;
  onDismiss: () => void;
}

export default function MicrobiomeDetailsBottomSheet({ bacteriaId, areaId, onDismiss }: Readonly<MicrobiomeDetailsBottomSheetProps>) {
  const saveFood = React.useContext(CatalogSaveContext);
  const sheetRef = useRef<BottomSheetModal>(null);
  const { colors } = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { dismissAll } = useBottomSheetModal();
  const [selectedTip, setSelectedTip] = useState<string | null>(null);
  const handleTipPress = ({ id: tipId, areas }: Tip) => {
    if (!areaId) {
      setSelectedTip(tipId);
      return;
    }
    const targetAreaId = areas.some(area => area.id === areaId) ? areaId : areas[0]?.id;
    if (!targetAreaId) return;
    dismissAll();
    router.push({ pathname: '/dashboard/area/[areaId]/details', params: { areaId: targetAreaId, tipId } });
  };
  const sheetDesign = useBottomSheetDesign();
  const bacteria = microbiome.find(item => item.id === bacteriaId);
  const area = bacteria?.areas.find(item => item.id === areaId);
  const renderBackdrop = useCallback(
    (props: React.ComponentProps<typeof BottomSheetBackdrop>) => (
      <BottomSheetBackdrop {...props} appearsOnIndex={0} disappearsOnIndex={-1} pressBehavior="close" />
    ),
    []
  );

  useEffect(() => {
    if (bacteriaId) sheetRef.current?.present();
    else sheetRef.current?.dismiss();
  }, [bacteriaId]);

  return (
    <BottomSheetModal
      ref={sheetRef}
      stackBehavior="push"
      snapPoints={areaId ? ['85%'] : undefined}
      enableDynamicSizing={!areaId}
      enablePanDownToClose
      backdropComponent={renderBackdrop}
      backgroundStyle={sheetDesign.backgroundStyle}
      handleComponent={sheetDesign.handleComponent}
      onDismiss={onDismiss}
    >
      <BottomSheetScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
        {bacteria && (
          <>
            <ThemedText type="title2" accessibilityRole="header">
              {t(`microbiome:${bacteria.titleKey}`)}
            </ThemedText>
            {area && <ThemedText style={{ color: colors.textSecondary }}>{t(`microbiome:${area.descriptionKey}`)}</ThemedText>}
            <ReferencedText
              key={bacteria.id}
              text={t(`microbiome:${bacteria.descriptionKey}`)}
              textType="default"
              references={bacteria.references}
              referencesTitle={t('common:nutritionTargetSection.references')}
            />
          </>
        )}
        {bacteria && <MicrobiomeTipLinks microbe={bacteria.id} onPress={handleTipPress} onSaveFood={saveFood} />}
        {selectedTip ? <TipDetailsBottomSheet tipId={selectedTip} onDismiss={() => setSelectedTip(null)} /> : null}
      </BottomSheetScrollView>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 8, gap: 12 },
});
