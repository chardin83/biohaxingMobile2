import { useTheme } from 'expo-router/react-navigation';
import type { PropsWithChildren } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Collapsible } from '../Collapsible';
import { IconSymbol } from '../ui/IconSymbol';

export function CatalogIngredientsCard({
  count,
  isOpen,
  onOpenChange,
  children,
}: Readonly<PropsWithChildren<{ count: number; isOpen?: boolean; onOpenChange?: (open: boolean) => void }>>) {
  const { colors } = useTheme();
  const { t } = useTranslation();

  return (
    <View style={[styles.card, { backgroundColor: colors.infoWeak, borderColor: colors.infoColor }]}>
      <Collapsible
        title={t('journal:nutritionLogger.catalogAnalysisTitle', { count })}
        subtitle={t('journal:nutritionLogger.catalogAnalysisDescription')}
        leftContent={<IconSymbol name="book" size={20} color={colors.infoColor} />}
        chevronPosition="right"
        initialCollapsed
        isOpen={isOpen}
        onOpenChange={onOpenChange}
        headingStyle={styles.heading}
        contentStyle={styles.content}
      >
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        {children}
      </Collapsible>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 16 },
  heading: { padding: 16, alignItems: 'flex-start', gap: 8 },
  content: { marginTop: 0, marginLeft: 0 },
  divider: { height: StyleSheet.hairlineWidth },
});
