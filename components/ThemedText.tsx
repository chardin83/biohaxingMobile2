import { useTheme } from 'expo-router/react-navigation';
import { StyleSheet, Text, type TextProps } from 'react-native';

import { AppTheme } from '@/src/theme/AppTheme';

export type ThemedTextVariant =
  | 'default'
  | 'defaultLarge'
  | 'title'
  | 'title2'
  | 'title3'
  | 'title4'
  | 'defaultSemiBold'
  | 'subtitle'
  | 'link'
  | 'caption'
  | 'value'
  | 'label'
  | 'explainer'
  | 'pill'
  | 'buttonText'
  | 'error';

export type ThemedTextProps = TextProps & {
  lightColor?: string;
  darkColor?: string;
  type?: ThemedTextVariant;
  uppercase?: boolean;
  numberOfLines?: number;
};

function getTextColor(colors: AppTheme['colors'], dark: boolean, type: ThemedTextProps['type'], lightColor?: string, darkColor?: string) {
  if (dark && darkColor) return darkColor;
  if (!dark && lightColor) return lightColor;
  if (type === 'label') return colors.textTertiary ?? colors.text;
  if (type === 'explainer') return colors.textMuted ?? colors.text;
  if (type === 'buttonText') return colors.textSecondary ?? colors.text;
  if (type === 'error') return colors.error;
  return colors.text;
}

function getTextStyle(type: ThemedTextProps['type'], colors: AppTheme['colors']) {
  switch (type) {
    case 'default':
      return styles.default;
    case 'defaultLarge':
      return styles.defaultLarge;
    case 'title':
      return styles.title;
    case 'title2':
      return styles.title2;
    case 'title3':
      return styles.title3;
    case 'title4':
      return styles.title4;
    case 'defaultSemiBold':
      return styles.defaultSemiBold;
    case 'subtitle':
      return styles.subtitle;
    case 'link':
      return [styles.link, { color: colors.tint ?? colors.primary }];
    case 'caption':
      return styles.caption;
    case 'label':
      return styles.label;
    case 'explainer':
      return styles.explainer;
    case 'pill':
      return styles.pill;
    case 'buttonText':
      return styles.buttonText;
    case 'error':
      return styles.error;
    default:
      return undefined;
  }
}

export function ThemedText({ style, lightColor, darkColor, type = 'default', uppercase = false, numberOfLines, ...rest }: ThemedTextProps) {
  const { colors, dark } = useTheme();

  const color = getTextColor(colors, dark, type, lightColor, darkColor);
  const textStyle = getTextStyle(type, colors);

  return (
    <Text
      style={[{ color }, textStyle, uppercase && styles.uppercase, style]}
      numberOfLines={numberOfLines} // Lägg till denna rad
      accessibilityRole={type === 'error' ? 'alert' : undefined}
      accessibilityLiveRegion={type === 'error' ? 'polite' : undefined}
      selectable={true}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  default: {
    fontSize: 14,
    lineHeight: 20,
  },
  defaultLarge: {
    fontSize: 16,
    lineHeight: 24,
  },
  defaultSemiBold: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '600',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    lineHeight: 40,
    marginBottom: 8,
  },
  title2: {
    fontSize: 24,
    fontWeight: '700',
    lineHeight: 32,
    marginBottom: 4,
  },
  title3: {
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 20,
    marginBottom: 4,
  },
  title4: {
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 18,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  caption: {
    fontSize: 12,
    lineHeight: 20,
  },
  link: {
    lineHeight: 30,
    fontSize: 16,
  },
  infoSection: {
    marginVertical: 16,
  },
  label: {
    fontSize: 13,
  },
  explainer: {
    fontSize: 12,
    lineHeight: 16,
  },
  pill: {
    fontSize: 10,
    lineHeight: 14,
  },
  buttonText: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '500',
  },
  uppercase: {
    textTransform: 'uppercase',
  },
  error: {
    fontSize: 14,
    fontStyle: 'italic',
  },
});
