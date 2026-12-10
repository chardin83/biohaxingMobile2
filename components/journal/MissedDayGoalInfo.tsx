import { useTheme } from 'expo-router/react-navigation';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { IconSymbol } from '@/components/ui/IconSymbol';
import { toDateKey } from '@/utils/dateUtils';

export default function MissedDayGoalInfo({ infoKey, fulfilled, dateKey }: Readonly<{
  infoKey?: string;
  fulfilled: boolean;
  dateKey: string;
}>) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  if (!infoKey || fulfilled || dateKey >= toDateKey(new Date())) return null;

  return (
    <View style={styles.row}>
      <IconSymbol name="info" size={14} color={colors.textMuted} />
      <ThemedText type="explainer">{t(infoKey)}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
