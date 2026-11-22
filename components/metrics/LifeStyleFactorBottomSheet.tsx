import { BottomSheetBackdrop, BottomSheetModal, BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { useTheme } from '@react-navigation/native';
import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/ThemedText';
import AppButton from '@/components/ui/AppButton';
import { useBottomSheetDesign } from '@/components/ui/BottomSheetDesign';
import Notice from '@/components/ui/Notice';
import type { LifeStyleId } from '@/constants/lifeStyle';

export function LifeStyleFactorTitle({
  name,
  onInfoPress,
  type = 'caption',
}: Readonly<{ name: string; onInfoPress: () => void; type?: 'caption' | 'default' }>) {
  const { t } = useTranslation('common');
  const { colors } = useTheme();
  return (
    <ThemedText type={type} style={styles.factorTitle} selectable={false}>
      <Text>{name}</Text>
      <Text
        accessibilityRole="button"
        accessibilityLabel={t('lifeStyle.aboutFactor', { factor: name })}
        onPress={event => {
          event.stopPropagation();
          onInfoPress();
        }}
        style={[styles.infoGlyph, { color: colors.textMuted }]}
      >
        {'\u00a0ⓘ'}
      </Text>
    </ThemedText>
  );
}

function LifeStyleFactorBackdrop(props: Readonly<React.ComponentProps<typeof BottomSheetBackdrop>>) {
  return <BottomSheetBackdrop {...props} appearsOnIndex={0} disappearsOnIndex={-1} pressBehavior="close" />;
}

export function LifeStyleFactorBottomSheet({ factor, onClose }: Readonly<{ factor: LifeStyleId; onClose: () => void }>) {
  const { t } = useTranslation('common');
  const { colors } = useTheme();
  const { iconColor, ...noticeStyle } = colors.lifeStyleNotice;
  const { bottom } = useSafeAreaInsets();
  const design = useBottomSheetDesign(colors);
  const sheet = useRef<BottomSheetModal>(null);

  useEffect(() => {
    sheet.current?.present();
  }, []);

  return (
    <BottomSheetModal
      ref={sheet}
      enableDynamicSizing
      enablePanDownToClose
      onDismiss={onClose}
      backgroundStyle={design.backgroundStyle}
      handleComponent={design.handleComponent}
      backdropComponent={LifeStyleFactorBackdrop}
    >
      <BottomSheetScrollView contentContainerStyle={[styles.content, { paddingBottom: bottom + 24 }]}>
        <ThemedText type="title2">{t(`lifeStyle.items.${factor}.name`)}</ThemedText>
        <ThemedText>{t(`lifeStyle.items.${factor}.description`)}</ThemedText>
        <Notice
          title={t('lifeStyle.whyLogged')}
          message={t(`lifeStyle.items.${factor}.loggingReason`)}
          iconColor={iconColor}
          style={noticeStyle}
        />
        <AppButton title={t('general.close')} onPress={() => sheet.current?.dismiss()} variant="primary" />
      </BottomSheetScrollView>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  factorTitle: { flex: 1 },
  infoGlyph: { fontSize: 14 },
  content: { paddingHorizontal: 20, paddingTop: 8, gap: 16 },
});
