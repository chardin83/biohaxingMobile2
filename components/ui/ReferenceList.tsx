import { useTheme } from 'expo-router/react-navigation';
import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Linking, Pressable, StyleSheet, View, type ViewInstance } from 'react-native';

import { Collapsible } from '@/components/Collapsible';
import { ThemedText } from '@/components/ThemedText';
import type { Reference } from '@/types/reference';

import { IconSymbol } from './IconSymbol';

export default function ReferenceList({
  title,
  references,
  isOpen,
  onOpenChange,
  focusedNumbers,
  onFocusReference,
}: Readonly<{
  title: string;
  references: readonly Reference[];
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  focusedNumbers?: readonly number[];
  onFocusReference?: (target: ViewInstance) => void;
}>) {
  const { colors } = useTheme();
  const firstFocusedRow = useRef<ViewInstance>(null);
  const firstFocusedNumber = focusedNumbers?.[0];
  useEffect(() => {
    if (!isOpen || !firstFocusedRow.current) return;
    const frame = requestAnimationFrame(() => {
      const target = firstFocusedRow.current;
      if (!target) return;
      onFocusReference?.(target);
      AccessibilityInfo.sendAccessibilityEvent(target, 'focus');
    });
    return () => cancelAnimationFrame(frame);
  }, [isOpen, focusedNumbers, onFocusReference]);

  if (!references.length) return null;

  return (
    <View style={styles.list}>
      <Collapsible
        title={title}
        initialCollapsed
        isOpen={isOpen}
        onOpenChange={onOpenChange}
        chevronPosition="right"
        leftContent={<IconSymbol name="library" size={18} color={colors.primary} />}
      >
        {references.map(({ label, url, authors, year }, index) => {
          const number = index + 1;
          const selected = focusedNumbers?.includes(number) ?? false;
          const attribution = `${authors} (${year})`;
          return (
            <Pressable
              key={url}
              ref={number === firstFocusedNumber ? firstFocusedRow : undefined}
              collapsable={false}
              style={[styles.row, selected && { backgroundColor: colors.primaryVeryWeak, borderColor: colors.primary }]}
              accessibilityRole="link"
              accessibilityLabel={`${attribution}. ${label}`}
              accessibilityState={{ selected }}
              onPress={() => Linking.openURL(url)}
            >
              <ThemedText type="caption">{number}.</ThemedText>
              <View style={styles.label}>
                <ThemedText type="caption" numberOfLines={1} ellipsizeMode="tail">{label}</ThemedText>
                <ThemedText type="label" style={styles.attribution}>{attribution}</ThemedText>
              </View>
              <IconSymbol name="externalLink" size={16} color={colors.primary} style={styles.externalLink} />
            </Pressable>
          );
        })}
      </Collapsible>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { marginTop: 8 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, minHeight: 36, paddingHorizontal: 6, borderRadius: 6, borderWidth: 1, borderColor: 'transparent' },
  label: { flex: 1 },
  attribution: { fontSize: 12 },
  externalLink: { alignSelf: 'center' },
});
