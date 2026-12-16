import { useTheme } from 'expo-router/react-navigation';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText, type ThemedTextVariant } from '@/components/ThemedText';
import { IconSymbol } from '@/components/ui/IconSymbol';

export default function TitleLink({
  title, type = 'default', onPress, accessibilityLabel = title, accessibilityHint, muted = false, compact = false, caption,
}: Readonly<{
  title: string;
  type?: ThemedTextVariant;
  onPress: () => void;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  muted?: boolean;
  compact?: boolean;
  caption?: string;
}>) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={caption ? `${accessibilityLabel}, ${caption}` : accessibilityLabel}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      style={({ pressed }) => [styles.link, compact && styles.compact, pressed && styles.pressed]}
    >
      <View style={styles.heading}>
        <ThemedText type={type} selectable={false} style={styles.title}>{title}</ThemedText>
        <IconSymbol name="chevron.right" size={muted ? 14 : 26} color={muted ? colors.textMuted : colors.primary} />
      </View>
      {caption ? <ThemedText type="caption" style={{ color: colors.textMuted }}>{caption}</ThemedText> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 8, minHeight: 44 },
  compact: { minHeight: 40 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: '100%' },
  title: { flexShrink: 1 },
  pressed: { opacity: 0.6 },
});
