import { useTheme } from 'expo-router/react-navigation';
import * as React from 'react';
import { Image, type ImageSourcePropType, Pressable, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import SettingIcon from '@/components/ui/SettingIcon';
import { SettingsCard as CardContainer } from '@/components/ui/SettingsCard';

import type { IconSymbolName } from './icon-symbol-map';
import { IconSymbol } from './IconSymbol';

export type CardLinkListRow = {
  readonly key: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly subtitleNumberOfLines?: number;
  readonly subtitleContent?: React.ReactNode;
  readonly value?: string;
  readonly iconName?: IconSymbolName;
  readonly icon?: React.ReactNode;
  readonly iconColor?: string;
  readonly image?: ImageSourcePropType;
  readonly accessory?: React.ReactNode;
  readonly onPress?: () => void;
  readonly expanded?: boolean;
  readonly disabled?: boolean;
  readonly content?: React.ReactNode;
  readonly errorText?: string;
};

type Props = {
  readonly rows: readonly CardLinkListRow[];
  readonly showIcon?: boolean;
  readonly footer?: React.ReactNode;
  readonly style?: StyleProp<ViewStyle>;
};

export function CardLinkList({ rows, showIcon = true, style, footer }: Props) {
  const { colors } = useTheme();
  const singleRow = rows.length === 1;
  const renderIcon = (row: CardLinkListRow) => {
    if (row.icon) return <View style={[styles.customIcon, { backgroundColor: colors.overlayLight }]}>{row.icon}</View>;
    if (row.image) return <Image source={row.image} style={styles.image} resizeMode="contain" />;
    return <SettingIcon size={40} iconName={row.iconName ?? 'public'} iconColor={row.iconColor} />;
  };

  return (
    <CardContainer style={style}>
      {rows.map((row, index) => (
        <View
          key={row.key}
          style={[
            index === rows.length - 1 ? styles.rowNoBorder : [styles.rowBorder, { borderBottomColor: colors.borderLight }],
            Boolean(row.errorText) && [
              styles.errorRow,
              { borderColor: colors.surfaceRedBorder, borderBottomColor: colors.surfaceRedBorder, backgroundColor: colors.surfaceRed },
            ],
          ]}
        >
          <Pressable
            onPress={row.onPress}
            disabled={row.disabled}
            accessibilityRole="button"
            accessibilityLabel={[row.title, row.value, row.subtitle, row.errorText].filter(Boolean).join('. ')}
            accessibilityState={{ expanded: row.expanded, disabled: row.disabled }}
            style={singleRow ? styles.container : styles.row}
          >
            <View style={styles.leftRow}>
              {showIcon && renderIcon(row)}
              <View style={styles.textColumn}>
                <ThemedText type="title3" style={styles.title}>
                  {row.title}
                </ThemedText>
                {Boolean(row.errorText) && (
                  <View style={styles.errorText}>
                    <IconSymbol name="error" size={16} color={colors.error} />
                    <ThemedText type="caption" accessibilityLiveRegion="polite" style={{ color: colors.error }}>
                      {row.errorText}
                    </ThemedText>
                  </View>
                )}
                {row.subtitle && (
                  <ThemedText type="caption" style={styles.subtitle} numberOfLines={row.subtitleNumberOfLines} ellipsizeMode="tail">
                    {row.subtitle}
                  </ThemedText>
                )}
                {row.subtitleContent}
              </View>
            </View>
            <View style={styles.rightColumn}>
              {row.accessory ??
                (row.value ? (
                  <ThemedText type={singleRow ? 'caption' : 'default'} style={[styles.value, !singleRow && { color: colors.textMuted }]} numberOfLines={1}>
                    {row.value}
                  </ThemedText>
                ) : null)}
            </View>
            <IconSymbol
              name="chevron.right"
              size={30}
              color={colors.text}
              style={[row.expanded === false && styles.collapsedChevron, row.expanded === true && styles.expandedChevron]}
            />
          </Pressable>
          {row.expanded && row.content}
        </View>
      ))}
      {footer}
    </CardContainer>
  );
}

const styles = StyleSheet.create({
  collapsedChevron: { transform: [{ rotate: '90deg' }] },
  expandedChevron: { transform: [{ rotate: '-90deg' }] },
  errorRow: { borderWidth: 1, borderBottomWidth: 1, borderRadius: 8 },
  errorText: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  customIcon: { width: 40, height: 40, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    width: '100%',
    borderRadius: 8,
  },
  leftRow: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
  },
  image: {
    width: 40,
    height: 40,
  },
  textColumn: {
    flex: 1,
    minWidth: 0,
    marginLeft: 12,
  },
  title: {},
  subtitle: {
    marginTop: 2,
  },
  rightColumn: {
    marginRight: 8,
    alignItems: 'flex-end',
    justifyContent: 'center',
    maxWidth: '60%',
  },
  value: {},
  cardContainer: {
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
    width: '100%',
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  rowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowNoBorder: {
    borderBottomWidth: 0,
  },
});

export default CardLinkList;
