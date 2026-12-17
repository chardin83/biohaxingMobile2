import { useTheme } from 'expo-router/react-navigation';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

import { ThemedText } from '../ThemedText';
import type { IconSymbolName } from './icon-symbol-map';
import { IconSymbol } from './IconSymbol';

interface DiscreetButtonProps {
  title: string;
  explainer?: string;
  onPress: () => void;
  disabled?: boolean;
  larger?: boolean;
  color?: string;
  icon?: IconSymbolName;
  rightIcon?: IconSymbolName;
  rightIconColor?: string;
  accessibilityRole?: 'button' | 'link';
}

const DiscreetButton: React.FC<DiscreetButtonProps> = ({
  title,
  explainer,
  onPress,
  disabled,
  larger,
  color,
  icon,
  rightIcon,
  rightIconColor,
  accessibilityRole = 'button',
}) => {
  const { colors } = useTheme();
  return (
    <TouchableOpacity
      style={styles.button}
      onPress={disabled ? undefined : onPress}
      activeOpacity={0.6}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={title}
      accessibilityHint={explainer}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
    >
      {icon && <IconSymbol name={icon} size={explainer ? 32 : 18} color={disabled ? colors.textMuted : (color ?? colors.primaryText)} />}
      <View style={styles.textColumn}>
        <ThemedText type="buttonText" style={[larger && styles.addTargetButtonText, { color: disabled ? colors.textMuted : (color ?? colors.primaryText) }]}>
          {title}
        </ThemedText>
        {Boolean(explainer) && (
          <ThemedText type="explainer" style={{ color: colors.textMuted }}>
            {explainer}
          </ThemedText>
        )}
      </View>
      {rightIcon && <IconSymbol name={rightIcon} size={18} color={disabled ? colors.textMuted : (rightIconColor ?? color ?? colors.primaryText)} />}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  textColumn: { flexShrink: 1, gap: 2 },
  addTargetButtonText: {
    fontSize: 16,
  },
  button: {
    minHeight: 48,
    paddingVertical: 4,
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
});

export default DiscreetButton;
