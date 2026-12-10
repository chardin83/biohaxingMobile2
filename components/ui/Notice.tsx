import { useTheme } from 'expo-router/react-navigation';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, Platform, Pressable, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import type { AppTheme } from '@/src/theme/AppTheme';
import { ThemedText } from '@/components/ThemedText';

import { CloseButton } from './CloseButton';
import type { IconSymbolName } from './icon-symbol-map';
import { IconSymbol } from './IconSymbol';

type NoticeVariant = 'info' | 'success' | 'warning' | 'tutorial' | 'subtle' | 'error' | 'errorOnWarm';

type NoticeProps = Readonly<{
  title?: string;
  message?: string;
  variant?: NoticeVariant;
  iconName?: IconSymbolName;
  iconColor?: string;
  showIcon?: boolean;
  onDismiss?: () => void;
  dismissLabel?: string;
  dismissAccessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}>;

export default function Notice({
  title,
  message,
  variant = 'info',
  iconName,
  iconColor: customIconColor,
  showIcon = true,
  onDismiss,
  dismissLabel,
  dismissAccessibilityLabel = 'Dismiss',
  style,
  children,
}: NoticeProps) {
  const { colors } = useTheme();
  const { t } = useTranslation('common');
  const [dismissed, setDismissed] = React.useState(false);
  const { isError, isSubtle, isTutorial, hasPlainIcon, iconSize, iconColor, iconHeight, resolvedIconName, backgroundColor, borderColor, accentColor, textStyle } =
    getNoticeAppearance(colors, variant, iconName);
  React.useEffect(() => {
    if (isError && Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibility([title, message].filter(Boolean).join('. '));
    }
  }, [isError, title, message]);
  const actionLabel = isTutorial ? t('general.understood') : dismissLabel;
  const messageContainerStyle = showIcon && !title && [styles.centeredMessage, { minHeight: iconHeight }];
  const dismiss = () => {
    if (isTutorial) setDismissed(true);
    onDismiss?.();
  };

  const alertProps = isError
    ? ({
        accessible: true,
        accessibilityLabel: [title, message].filter(Boolean).join('. '),
        accessibilityRole: 'alert',
        accessibilityLiveRegion: 'polite',
      } as const)
    : undefined;

  if (dismissed) return null;

  return (
    <View
      {...alertProps}
      style={[
        styles.container,
        {
          backgroundColor,
          borderColor,
        },
        style,
      ]}
    >
      {showIcon && (
        <View
          style={[
            styles.icon,
            {
              backgroundColor: colors.cardBackground,
              borderColor: accentColor,
            },
            hasPlainIcon && styles.plainIcon,
            isSubtle && styles.subtleIcon,
          ]}
        >
          <IconSymbol name={resolvedIconName} size={iconSize} color={customIconColor ?? iconColor} />
        </View>
      )}
      <View style={styles.textContainer}>
        {title ? (
          <ThemedText type="defaultSemiBold" style={textStyle}>
            {title}
          </ThemedText>
        ) : null}
        {message ? (
          <View style={messageContainerStyle}>
            <ThemedText type={isSubtle ? 'explainer' : 'caption'} style={textStyle}>
              {message}
            </ThemedText>
          </View>
        ) : null}
        {children}
        {(isTutorial || (onDismiss && actionLabel)) && (
          <Pressable onPress={dismiss} accessibilityRole="button" accessibilityLabel={actionLabel} style={styles.dismissAction}>
            <ThemedText type="defaultSemiBold" style={{ color: accentColor }}>
              {actionLabel}
            </ThemedText>
            <IconSymbol name="check" size={18} color={accentColor} />
          </Pressable>
        )}
      </View>
      {!isTutorial && onDismiss && !actionLabel && <CloseButton onPress={onDismiss} accessibilityLabel={dismissAccessibilityLabel} />}
    </View>
  );
}

function getNoticeAppearance(colors: AppTheme['colors'], variant: NoticeVariant, iconName?: IconSymbolName) {
  const isWarmError = variant === 'errorOnWarm';
  const isError = variant === 'error' || isWarmError;
  const isSubtle = variant === 'subtle';
  const isTutorial = variant === 'tutorial';
  const hasPlainIcon = variant === 'info' || isError || isTutorial;
  const defaultIconSize = isSubtle ? 22 : 16;
  const iconSize = iconName || hasPlainIcon ? 26 : defaultIconSize;
  const isWarning = variant === 'warning';

  const variantStyles = {
    error: { backgroundColor: 'rgba(255,59,48,0.1)', accentColor: colors.error, iconName: 'error' },
    errorOnWarm: { ...colors.noticeErrorOnWarm, iconName: 'error' },
    subtle: { backgroundColor: 'transparent', accentColor: colors.textMuted, iconName: 'privacy' },
    info: { backgroundColor: colors.infoWeak, accentColor: colors.infoColor, iconName: 'info' },
    success: { backgroundColor: colors.surfaceGreen, accentColor: colors.surfaceGreenBorder, iconName: 'check' },
    warning: { backgroundColor: colors.surfaceWarning, accentColor: colors.warning, iconName: 'warning' },
    tutorial: { backgroundColor: colors.primaryVeryWeak, accentColor: colors.primary, iconName: 'info' },
  } as const;

  const { backgroundColor, accentColor, iconName: defaultIconName } = variantStyles[variant];
  let iconColor = accentColor;
  let borderColor = isSubtle ? colors.borderLight : accentColor;
  if (isWarmError) {
    iconColor = colors.noticeErrorOnWarm.iconColor;
    borderColor = colors.noticeErrorOnWarm.borderColor;
  }
  if (variant === 'success') iconColor = colors.noticeSuccessIcon;
  const textColor = isWarning || isTutorial || isError ? accentColor : undefined;
  const textStyle = textColor ? { color: textColor } : undefined;
  return {
    isError,
    isSubtle,
    isTutorial,
    hasPlainIcon,
    iconSize,
    iconColor,
    iconHeight: isSubtle ? styles.subtleIcon.height : styles.icon.height,
    resolvedIconName: iconName ?? defaultIconName,
    backgroundColor,
    borderColor,
    accentColor,
    textStyle,
  };
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 16,
    padding: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
  },
  subtleIcon: { backgroundColor: 'transparent', borderWidth: 0, width: 26, height: 26 },
  plainIcon: { backgroundColor: 'transparent', borderWidth: 0 },
  icon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    marginRight: 10,
  },
  textContainer: {
    flex: 1,
    gap: 2,
  },
  centeredMessage: { justifyContent: 'center' },
  dismissAction: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-end',
    gap: 6,
    minHeight: 24,
    paddingHorizontal: 4,
    marginTop: 4,
  },
});
