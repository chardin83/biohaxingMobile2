import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import type { ThemedTextVariant } from '@/components/ThemedText';
import TipDetailsBottomSheet from '@/components/ui/TipDetailsBottomSheet';
import TitleLink from '@/components/ui/TitleLink';

export default function TipTitleLink({
  tipId,
  title,
  type = 'defaultSemiBold',
  style,
}: Readonly<{
  tipId: string;
  title: string;
  type?: ThemedTextVariant;
  style?: StyleProp<ViewStyle>;
}>) {
  const { t } = useTranslation('journal');
  const [open, setOpen] = useState(false);
  return (
    <View style={[styles.container, style]}>
      <TitleLink title={title} type={type} accessibilityHint={t('tipDetails.openHint')} onPress={() => setOpen(true)} />
      {open && <TipDetailsBottomSheet tipId={tipId} onDismiss={() => setOpen(false)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
});
