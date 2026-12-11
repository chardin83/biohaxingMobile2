import { useTheme } from 'expo-router/react-navigation';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '../ThemedText';
import AppButton from '../ui/AppButton';
import { Card } from '../ui/Card';

export function NutritionLoggerPlaceholder({ preview }: Readonly<{ preview?: boolean }>) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  return (
    <>
      {!preview && (
        <AppButton
          title={t('journal:nutritionLogger.addNutrition')}
          onPress={() => undefined}
          disabled
          variant="primary"
          icon="camera"
          rightIcon="sparkles"
          style={journalMealLogButtonStyle}
        />
      )}
      <Card style={styles.macroSkeletonCard}>
        <ThemedText type="title3">{t('common:nutritionGoals.logger.title')}</ThemedText>
        <View style={styles.macroSkeletonRow} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <View style={[styles.macroSkeletonChart, { borderColor: colors.textWeak }]} />
          <View style={styles.macroSkeletonValues}>
            {[0, 1, 2].map(row => (
              <View key={row} style={[styles.skeletonValue, { backgroundColor: colors.textWeak }]} />
            ))}
          </View>
        </View>
      </Card>
      <Card style={styles.summarySkeletonCard}>
        <ThemedText type="title3">{t('journal:nutritionLogger.summaryTitle')}</ThemedText>
        <View style={styles.summaryQuickRow} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <View style={[styles.summarySkeletonValue, { backgroundColor: colors.textWeak }]} />
          <View style={[styles.summarySkeletonValue, { backgroundColor: colors.textWeak }]} />
        </View>
      </Card>
      <Card style={styles.targetSkeletonCard}>
        {(['periodDaily', 'periodWeekly'] as const).map(period => (
          <View key={period} style={styles.targetSkeletonSection}>
            <ThemedText type="title3">{t(`journal:nutritionLogger.${period}`)}</ThemedText>
            <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.targetSkeletonSection}>
              <View style={[styles.skeletonValue, { backgroundColor: colors.textWeak }]} />
              <View style={[styles.targetSkeletonProgress, { backgroundColor: colors.textWeak }]} />
            </View>
          </View>
        ))}
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  logButton: { alignSelf: 'center', width: '87%', marginBottom: 16 },
  macroSkeletonCard: { padding: 16, marginBottom: 16, gap: 16 },
  macroSkeletonRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  macroSkeletonChart: { width: 100, height: 100, borderRadius: 50, borderWidth: 8, margin: 2 },
  macroSkeletonValues: { flex: 1, gap: 12 },
  skeletonValue: { width: '85%', height: 16, borderRadius: 8 },
  summarySkeletonCard: { flexDirection: 'row', alignItems: 'center', minHeight: 52 },
  summarySkeletonValue: { width: 32, height: 14, borderRadius: 7 },
  targetSkeletonCard: { gap: 20 },
  targetSkeletonSection: { gap: 8 },
  targetSkeletonProgress: { height: 6, borderRadius: 3 },
  summaryQuickRow: { marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: 10 },
});

export const journalMealLogButtonStyle = styles.logButton;
