import { useTheme } from 'expo-router/react-navigation';
import { PropsWithChildren, useState } from 'react';
import { StyleProp, StyleSheet, TextStyle, TouchableOpacity, View, ViewStyle } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { IconSymbol } from '@/components/ui/IconSymbol';

export function Collapsible({
  children,
  title,
  subtitle,
  headingStyle,
  titleStyle,
  subtitleStyle,
  leadingAction,
  leftContent,
  rightContent,
  chevronPosition = 'left',
  chevronColor,
  chevronStyle,
  contentStyle,
  accessibilityLabel,
  accessibilityHint,
  initialCollapsed = false, // ny prop
  isOpen: controlledIsOpen,
  onOpenChange,
  titleType = 'defaultSemiBold', // ny prop
}: PropsWithChildren & {
  title: string;
  subtitle?: string;
  headingStyle?: StyleProp<ViewStyle>;
  titleStyle?: StyleProp<TextStyle>;
  subtitleStyle?: StyleProp<TextStyle>;
  leadingAction?: React.ReactNode;
  leftContent?: React.ReactNode;
  rightContent?: React.ReactNode;
  chevronPosition?: 'left' | 'right';
  chevronColor?: string;
  chevronStyle?: StyleProp<TextStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  initialCollapsed?: boolean; // ny prop
  isOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  titleType?: 'default' | 'title' | 'title2' | 'title3' | 'defaultSemiBold' | 'subtitle' | 'link' | 'caption' | 'value' | 'label' | 'explainer'; // ny prop
}) {
  const [internalIsOpen, setInternalIsOpen] = useState(!initialCollapsed);
  const isOpen = controlledIsOpen ?? internalIsOpen;
  const { colors } = useTheme();
  const chevron = <IconSymbol name="chevron.right" size={32} color={chevronColor ?? colors.icon} style={[{ transform: [{ rotate: isOpen ? '-90deg' : '90deg' }] }, chevronStyle]} />;

  const heading = (
    <TouchableOpacity
      style={[styles.heading, leadingAction ? styles.actionHeading : undefined, headingStyle]}
      onPress={() => {
        setInternalIsOpen(!isOpen);
        onOpenChange?.(!isOpen);
      }}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? (subtitle ? `${title}, ${subtitle}` : title)}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ expanded: isOpen }}
    >
      {chevronPosition === 'left' && chevron}
      {leftContent}
      {subtitle ? (
        <View style={styles.title}>
          <ThemedText type={titleType} style={titleStyle}>{title}</ThemedText>
          <ThemedText type="caption" style={subtitleStyle}>{subtitle}</ThemedText>
        </View>
      ) : (
        <ThemedText type={titleType} style={[styles.title, titleStyle]}>{title}</ThemedText>
      )}
      {rightContent}
      {chevronPosition === 'right' && chevron}
    </TouchableOpacity>
  );

  return (
    <>
      {leadingAction ? (
        <View style={styles.heading}>
          {leadingAction}
          {heading}
        </View>
      ) : heading}
      {isOpen && <View style={[styles.content, contentStyle]}>{children}</View>}
    </>
  );
}

const styles = StyleSheet.create({
  actionHeading: { flex: 1 },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    flex: 1,
  },
  content: {
    marginTop: 6,
    marginLeft: 24,
  },
});
