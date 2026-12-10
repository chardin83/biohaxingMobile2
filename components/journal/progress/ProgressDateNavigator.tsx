import { useTheme } from 'expo-router/react-navigation';
import { useTranslation } from 'react-i18next';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { IconSymbol } from '@/components/ui/IconSymbol';

type ProgressDateNavigatorProps = {
  label: string;
  compact?: boolean;
  canGoForward: boolean;
  onBack: () => void;
  onForward: () => void;
};

const ProgressDateNavigator = ({ label, canGoForward, onBack, onForward, compact = false }: ProgressDateNavigatorProps) => {
  const { colors } = useTheme();
  const { t } = useTranslation('common');

  return (
    <View style={[styles.row, compact && styles.compactRow]}>
      <TouchableOpacity onPress={onBack} style={styles.arrow} accessibilityRole="button" accessibilityLabel={t('general.previousPeriod')}>
        <IconSymbol name="chevron.left" size={32} color={colors.primary} />
      </TouchableOpacity>
      <ThemedText type="caption" style={[styles.label, { color: colors.textMuted }]}>
        {label}
      </ThemedText>
      <TouchableOpacity
        onPress={onForward}
        style={styles.arrow}
        disabled={!canGoForward}
        accessibilityRole="button"
        accessibilityLabel={t('general.nextPeriod')}
        accessibilityState={{ disabled: !canGoForward }}
      >
        <IconSymbol name="chevron.right" size={32} color={canGoForward ? colors.primary : colors.border} />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  compactRow: { flex: 1, minWidth: 176, marginBottom: 0, gap: 2 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 8,
  },
  label: {
    flexShrink: 1,
    textAlign: 'center',
  },
  arrow: {
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default ProgressDateNavigator;
