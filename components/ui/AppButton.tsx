import { useTheme } from 'expo-router/react-navigation';
import React from 'react';
import { Platform, StyleProp, StyleSheet, TouchableOpacity, View, ViewStyle } from 'react-native';

import { globalStyles } from '@/src/theme/globalStyles';
import { ThemedText } from '@/components/ThemedText';
import { IconSymbolName } from '@/components/ui/icon-symbol-map';
import { IconSymbol } from '@/components/ui/IconSymbol';

type Variant = 'primary' | 'secondary' | 'danger' | 'xp' | 'premium';

interface AppButtonProps {
  title: string;
  onPress: () => void;
  variant?: Variant;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  busy?: boolean;
  glow?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  icon?: IconSymbolName;
  rightIcon?: IconSymbolName;
  rightIconAtEdge?: boolean;
  disabledText?: string;
  content?: React.ReactNode;
}

const AppButton: React.FC<AppButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  style,
  disabled = false,
  busy = false,
  glow = false,
  accessibilityLabel,
  accessibilityHint,
  icon,
  rightIcon,
  rightIconAtEdge = false,
  disabledText,
  content,
}) => {
  const { colors } = useTheme();
  const leftIcon = icon ?? (variant === 'premium' ? 'crown' : undefined);
  const resolvedRightIcon = rightIcon ?? (variant === 'premium' ? 'chevron.right' : undefined);
  const rightIconSize = resolvedRightIcon === 'chevron.left' || resolvedRightIcon === 'chevron.right' ? 32 : 18;
  const textOnly = !leftIcon && !resolvedRightIcon && !rightIconAtEdge;

  const isPrimary = variant === 'primary';
  const variantStyles = {
    primary: { button: { borderColor: colors.primary }, text: { color: colors.primaryText } },
    secondary: { button: { backgroundColor: 'transparent', borderColor: colors.secondary }, text: { color: colors.textLight } },
    danger: { button: { backgroundColor: 'transparent', borderColor: colors.error }, text: { color: colors.error } },
    xp: { button: { borderColor: colors.xp }, text: { color: colors.xp } },
    premium: { button: { borderColor: colors.premium }, text: { color: colors.premium } },
  } satisfies Record<Variant, { button: ViewStyle; text: { color: string } }>;
  const { button: buttonVariantStyle, text: textColorStyle } = variantStyles[variant];

  const isDisabled = disabled || busy;
  const iconColor = isDisabled ? colors.textMuted : textColorStyle.color;

  return (
    <>
      <TouchableOpacity
        onPress={onPress}
        style={[
          styles.button,
          buttonVariantStyle,
          isPrimary &&
            glow && {
              ...(Platform.OS === 'ios'
                ? {
                    backgroundColor: colors.buttonGlowBackground,
                    shadowColor: colors.buttonGlow,
                    shadowOffset: { width: 0, height: 0 },
                    shadowOpacity: 0.7,
                    shadowRadius: 8,
                  }
                : {
                    elevation: 20,
                    shadowColor: colors.buttonGlow,
                  }),
            },
          isDisabled && styles.disabled,
          style,
        ]}
        disabled={isDisabled}
        accessibilityLabel={accessibilityLabel || title}
        accessibilityRole="button"
        accessibilityState={{ disabled: isDisabled, busy }}
        accessibilityHint={accessibilityHint}
        accessible
      >
        <View style={styles.buttonContent}>
          <View style={[styles.content, textOnly && styles.textOnlyContent, variant === 'premium' && styles.premiumContent, rightIconAtEdge && [styles.edgeContent, { paddingHorizontal: rightIconSize + 10 }]]}>
            {leftIcon && <IconSymbol name={leftIcon} size={26} color={iconColor} />}

            <ThemedText type="defaultSemiBold" selectable={false} style={[styles.text, textOnly && styles.textOnlyLabel, textColorStyle, variant === 'premium' && styles.premiumText]}>
              {title}
            </ThemedText>

            {resolvedRightIcon &&
              (rightIconAtEdge ? (
                <View style={styles.edgeIcon}>
                  <IconSymbol name={resolvedRightIcon} size={rightIconSize} color={iconColor} />
                </View>
              ) : (
                <IconSymbol name={resolvedRightIcon} size={rightIconSize} color={iconColor} />
              ))}
          </View>

          {content}
        </View>
      </TouchableOpacity>

      {disabled && disabledText && (
        <ThemedText type="explainer" style={styles.disabledText}>
          {disabledText}
        </ThemedText>
      )}
    </>
  );
};

const baseStyle: ViewStyle = {
  minHeight: 48,
  minWidth: 48,
  paddingVertical: 14,
  paddingHorizontal: 18,
  borderRadius: globalStyles.borders.borderRadius,
  alignItems: 'center',
  justifyContent: 'center',
};

const styles = StyleSheet.create({
  button: {
    ...baseStyle,
    borderWidth: 1.5,
  },
  disabled: {
    opacity: 0.5,
  },
  buttonContent: {
    width: '100%',
    alignItems: 'center',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  textOnlyContent: { width: '100%', flexDirection: 'column', alignItems: 'stretch' },
  textOnlyLabel: { flexShrink: 0 },
  edgeContent: { width: '100%' },
  edgeIcon: { position: 'absolute', right: 0 },
  premiumContent: { width: '100%' },
  premiumText: { flex: 1, flexShrink: 1 },
  text: {
    flexShrink: 1,
    textAlign: 'center',
    fontWeight: 'bold',
    textTransform: 'uppercase',
    letterSpacing: 1,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },

  disabledText: {
    textAlign: 'center',
    marginBottom: 18,
    marginTop: 2,
  },
});

export default AppButton;
