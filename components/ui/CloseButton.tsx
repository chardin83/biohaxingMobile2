import { useTheme } from 'expo-router/react-navigation';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, type StyleProp, StyleSheet, type ViewStyle } from 'react-native';

import { IconSymbol } from './IconSymbol';

type Props = Readonly<{
  onPress: () => void;
  color?: string;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}>;

export function CloseButton({ onPress, color, accessibilityLabel, style }: Props) {
  const { colors } = useTheme();
  const { t } = useTranslation('common');
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? t('general.close')} style={[styles.button, style]}>
      <IconSymbol name="close" size={14} color={color ?? colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
});
