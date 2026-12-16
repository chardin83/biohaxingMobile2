import { useTheme } from 'expo-router/react-navigation';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Collapsible } from '@/components/Collapsible';
import { ThemedText } from '@/components/ThemedText';
import { IconSymbol } from '@/components/ui/IconSymbol';
import type { SupplementTime } from '@/src/domain/SupplementTime';
import { buildSupplementPeriod } from '@/utils/supplementPeriod';

type Props = {
  dateLabel: string;
  entries: SupplementTime[];
  items: ReturnType<typeof buildSupplementPeriod>['items'];
  selectedId?: string;
  onSelect: (id: string) => void;
};

export default function SupplementLogDetails({ dateLabel, entries, items, selectedId, onSelect }: Readonly<Props>) {
  const { colors } = useTheme();
  const { t } = useTranslation('metrics');
  const muted = { color: colors.textMuted };
  const divider = <View style={[styles.divider, { backgroundColor: colors.borderLight }]} />;
  const doses = [...entries].sort((a, b) => a.time.localeCompare(b.time));
  const selectedStyle = { backgroundColor: colors.accentWeak, borderColor: colors.accentStrong };

  return (
    <View testID="metric-chart-supplement-details" style={[styles.card, { backgroundColor: colors.cardBackground, borderColor: colors.borderLight }]}>
      <View style={styles.header}>
        <IconSymbol name="pill" size={40} color={colors.accentStrong} />
        <View style={styles.name}>
          <ThemedText type="defaultSemiBold">{t('trendChart.supplements')}</ThemedText>
          <ThemedText type="caption" style={muted}>{dateLabel}</ThemedText>
        </View>
      </View>
      {divider}
      {!doses.length && <ThemedText type="caption" style={muted}>{t('trendChart.noSupplements')}</ThemedText>}
      {doses.map(({ id, name, time, quantity, unit }) => {
        const key = id || name;
        const selected = selectedId === key;
        return (
          <Pressable
            key={`${key}-${time}`}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onSelect(key)}
            style={[styles.row, selected && selectedStyle]}
          >
            <ThemedText type="caption" style={muted}>{time}</ThemedText>
            <ThemedText style={styles.name}>{name}</ThemedText>
            <ThemedText type="defaultSemiBold">{quantity} {unit}</ThemedText>
          </Pressable>
        );
      })}
      {items.length > 0 && (
        <>
          {divider}
          <Collapsible
            initialCollapsed
            title={t('trendChart.periodSupplements')}
            titleType="caption"
            chevronPosition="right"
            headingStyle={styles.heading}
            contentStyle={styles.list}
          >
            {items.map(({ id, name, dates }) => (
              <Pressable
                key={id}
                accessibilityRole="button"
                accessibilityState={{ selected: selectedId === id }}
                onPress={() => onSelect(id)}
                style={[styles.row, selectedId === id && selectedStyle]}
              >
                <ThemedText style={styles.name}>{name}</ThemedText>
                <ThemedText type="caption" style={[styles.days, { borderColor: colors.accentStrong }]}>
                  {t('trendChart.lifeStyleDayCount', { count: dates.size })}
                </ThemedText>
              </Pressable>
            ))}
          </Collapsible>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: 8, borderWidth: 1, borderRadius: 12, padding: 12, gap: 8 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { flex: 1 },
  divider: { height: StyleSheet.hairlineWidth, marginVertical: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 8, borderRadius: 6, borderWidth: 1, borderColor: 'transparent' },
  heading: { minHeight: 44 },
  list: { marginLeft: 0, gap: 4 },
  days: { textAlign: 'center', minWidth: 76, borderWidth: 1, borderRadius: 12, padding: 8 },
});
