import { router } from 'expo-router';
import { useTheme } from 'expo-router/react-navigation';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import AppButton from '@/components/ui/AppButton';
import RadioButton from '@/components/ui/inputs/RadioButton';
import SettingsCard from '@/components/ui/SettingsCard';
import StepsContainer from '@/components/ui/StepsContainer';
import { useStorage } from '@/src/context/StorageContext';

import type { NutritionStepNavigation } from './nutritionStepNavigation';

const ACTIVITY_LEVELS = [
  { key: 'bedbound', pal: 1.1 },
  { key: 'sedentary', pal: 1.2 },
  { key: 'light', pal: 1.4 },
  { key: 'moderate', pal: 1.6 },
  { key: 'active', pal: 1.8 },
  { key: 'veryActive', pal: 2.0 },
  { key: 'highlyActive', pal: 2.2 },
  { key: 'eliteAthlete', pal: 2.4 },
] as const;

export default function NutritionActivitySettings({ currentStep = 2, totalSteps = 4, onContinue, onBack }: NutritionStepNavigation = {}) {
  const { t, i18n } = useTranslation('common');
  const { colors } = useTheme();
  const { userProfile, updateUserProfile } = useStorage();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const selected = userProfile.activityPal;

  const selectLevel = async (pal: number) => {
    setSaving(true);
    setError(false);
    try {
      await updateUserProfile({ activityPal: pal });
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <StepsContainer
      title={t('nutritionGoals.activity.title')}
      description={t('nutritionGoals.activity.description')}
      currentStep={currentStep}
      totalSteps={totalSteps}
      onBackPress={onBack}
      footerHelp={!ACTIVITY_LEVELS.some(level => level.pal === selected) ? t('onboarding.selectActivity') : undefined}
      footer={
        <AppButton
          title={t('onboarding.continue')}
          variant="primary"
          rightIcon="chevron.right"
          busy={saving}
          disabled={saving || !ACTIVITY_LEVELS.some(level => level.pal === selected)}
          onPress={onContinue ?? (() => router.push('/settings/nutrition-summary'))}
        />
      }
    >
      <SettingsCard>
        {ACTIVITY_LEVELS.map((level, index) => {
          const title = t(`nutritionGoals.activity.${level.key}.title`);
          const description = t(`nutritionGoals.activity.${level.key}.description`);
          return (
            <RadioButton
              key={level.key}
              selected={selected === level.pal}
              disabled={saving}
              onPress={() => selectLevel(level.pal)}
              accessibilityLabel={`${title}. ${description}. PAL ${level.pal}`}
              style={[
                styles.option,
                index < ACTIVITY_LEVELS.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.borderLight },
              ]}
            >
              <View style={styles.optionText}>
                <ThemedText type="title3">
                  {index + 1}. {title}
                </ThemedText>
                <ThemedText type="caption" style={{ color: colors.textMuted }}>
                  {description}
                </ThemedText>
                <ThemedText type="caption" style={{ color: colors.primary }}>
                  PAL {new Intl.NumberFormat(i18n.language, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(level.pal)}
                </ThemedText>
              </View>
            </RadioButton>
          );
        })}
      </SettingsCard>
      {error && (
        <ThemedText type="error" style={styles.error}>
          {t('nutritionGoals.activity.saveError')}
        </ThemedText>
      )}
    </StepsContainer>
  );
}

const styles = StyleSheet.create({
  option: { padding: 16 },
  optionText: { flex: 1, gap: 6 },
  error: { marginTop: 12 },
});
