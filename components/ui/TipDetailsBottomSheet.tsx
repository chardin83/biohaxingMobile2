import { BottomSheetBackdrop, BottomSheetModal, BottomSheetScrollView, useBottomSheetModal } from '@gorhom/bottom-sheet';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/ThemedText';
import ReferencedText from '@/components/ui/ReferencedText';
import { tips } from '@/locales/tips';

import AppButton from './AppButton';
import { useBottomSheetDesign } from './BottomSheetDesign';
import { CancelButton } from './CancelButton';

export default function TipDetailsBottomSheet({ tipId, onDismiss }: Readonly<{ tipId: string | null; onDismiss: () => void }>) {
  const sheetRef = useRef<BottomSheetModal>(null);
  const { t } = useTranslation(['common', 'tips']);
  const insets = useSafeAreaInsets();
  const design = useBottomSheetDesign();
  const tip = tips.find(item => item.id === tipId);
  const { dismissAll } = useBottomSheetModal();
  const openFullTip = () => {
    const areaId = tip?.areas[0]?.id;
    if (!tip || !areaId) return;
    dismissAll();
    router.push({ pathname: '/dashboard/area/[areaId]/details', params: { areaId, tipId: tip.id } });
  };
  const backdrop = useCallback(
    (props: React.ComponentProps<typeof BottomSheetBackdrop>) => (
      <BottomSheetBackdrop {...props} appearsOnIndex={0} disappearsOnIndex={-1} pressBehavior="close" />
    ),
    []
  );
  useEffect(() => {
    if (tipId) sheetRef.current?.present();
    else sheetRef.current?.dismiss();
  }, [tipId]);

  return (
    <BottomSheetModal
      ref={sheetRef}
      stackBehavior="push"
      snapPoints={['85%']}
      enableDynamicSizing={false}
      enablePanDownToClose
      backdropComponent={backdrop}
      backgroundStyle={design.backgroundStyle}
      handleComponent={design.handleComponent}
      onDismiss={onDismiss}
    >
      <BottomSheetScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
        {tip && (
          <>
            <ThemedText type="title2" accessibilityRole="header">
              {t(`tips:${tip.title}`)}
            </ThemedText>
            <ReferencedText text={t(`tips:${tip.description.descriptionKey}`)} textType="default" />
            <AppButton
              title={t('common:tipDetails.viewFullTip')}
              variant="primary"
              rightIcon="chevron.right"
              rightIconAtEdge
              onPress={openFullTip}
            />
          </>
        )}
        <CancelButton title={t('common:general.close')} onPress={() => sheetRef.current?.dismiss()} />
      </BottomSheetScrollView>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({ content: { paddingHorizontal: 20, paddingTop: 8, gap: 16 } });
