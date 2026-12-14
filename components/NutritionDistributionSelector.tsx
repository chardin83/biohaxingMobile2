import { useTheme } from 'expo-router/react-navigation';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { useMacros } from '@/hooks/nutrition/useMacros';
import type { NutritionDistribution } from '@/src/context/storage/userProfile/userProfileTypes';

import { ThemedText } from './ThemedText';
import { IconSymbol } from './ui/IconSymbol';
import RadioButton from './ui/inputs/RadioButton';
import SettingsCard from './ui/SettingsCard';

export default function NutritionDistributionSelector({
  value,
  onChange,
  disabled = false,
  birthDate,
}: Readonly<{
  value: NutritionDistribution;
  onChange: (value: NutritionDistribution) => void;
  disabled?: boolean;
  birthDate?: string;
}>) {
  const { t } = useTranslation('common');
  const { colors } = useTheme();
  const { macros, distributionChoices, distributionForAge } = useMacros();
  return (
    <SettingsCard>
      {distributionChoices.map((choice, index) => {
        const title = t(`nutritionGoals.distributions.${choice}`);
        const percentages = choice === 'custom' ? undefined : distributionForAge(choice, birthDate);
        const description = choice === 'custom' ? t('nutritionGoals.customDescription') : t('nutritionGoals.distributionRatio', percentages ?? {});
        return (
          <RadioButton
            key={choice}
            selected={value === choice}
            accessibilityLabel={`${title}, ${description}`}
            disabled={disabled}
            style={[
              styles.distributionOption,
              index < distributionChoices.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.borderLight },
            ]}
            onPress={() => onChange(choice)}
          >
            <View style={styles.optionLabel}>
              <ThemedText type="title3">{title}</ThemedText>
              {choice === 'custom' && (
                <ThemedText type="caption" style={{ color: colors.textMuted }}>
                  {description}
                </ThemedText>
              )}
              {choice !== 'custom' && (
                <View style={styles.distributionMacros}>
                  {macros.map(macro => (
                    <View key={macro.key} style={styles.distributionMacro}>
                      <IconSymbol name={macro.icon} size={16} color={macro.color} />
                      <View style={styles.distributionValue}>
                        <ThemedText type="default">{percentages![macro.key]} %</ThemedText>
                        <ThemedText type="caption" style={[styles.distributionLabel, { color: colors.textMuted }]}>
                          {t(`nutritionGoals.${macro.key}`).toLowerCase()}
                        </ThemedText>
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </View>
          </RadioButton>
        );
      })}
    </SettingsCard>
  );
}

const styles = StyleSheet.create({
  distributionOption: { padding: 16 },
  optionLabel: { flex: 1, gap: 4 },
  distributionMacros: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  distributionMacro: { flexDirection: 'row', alignItems: 'flex-start', gap: 4 },
  distributionValue: { gap: 2 },
  distributionLabel: { fontSize: 10, lineHeight: 14 },
});
