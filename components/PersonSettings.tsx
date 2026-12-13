import { router, useLocalSearchParams } from 'expo-router';
import { useTheme } from 'expo-router/react-navigation';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View, type ViewInstance } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import Container, { type ContainerScrollRef } from '@/components/ui/Container';
import SettingsCard from '@/components/ui/SettingsCard';
import { useMacros } from '@/hooks/nutrition/useMacros';
import { useStorage } from '@/src/context/StorageContext';
import { ClockTime } from '@/types/ClockTime';
import { formatClockTime } from '@/utils/dateUtils';
import { DEFAULT_BEDTIME } from '@/utils/sleepTimeUtils';

import NumberStepper from './NumberStepper';
import PersonalDetailsSettings from './PersonalDetailsSettings';
import CardLinkList from './ui/CardLinkList';
import { IconSymbol } from './ui/IconSymbol';
import { DateTimeInput } from './ui/inputs/DateTimeInput';
import SettingIcon from './ui/SettingIcon';

const RECOMMENDED_BEDTIME_START: ClockTime = '22:00';
const RECOMMENDED_BEDTIME_END: ClockTime = '23:00';

function timeStringToDate(time: string): Date {
  const [hours, minutes] = time.split(':').map(Number);
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return date;
}

export function dateToClockTime(date: Date): ClockTime {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}` as ClockTime;
}

export default function PersonSettings() {
  const { focus } = useLocalSearchParams<{ focus?: string }>();
  const containerRef = React.useRef<ContainerScrollRef>(null);
  const bedtimeRef = React.useRef<ViewInstance>(null);
  const { t, i18n } = useTranslation('common');
  const { colors } = useTheme();
  const { macros } = useMacros();
  const { userProfile, updateUserProfile } = useStorage();
  const [maxHeartRate, setMaxHeartRate] = React.useState(195);
  const [bedtime, setBedtime] = React.useState<Date>(() => timeStringToDate(DEFAULT_BEDTIME));
  const nutritionGoals = userProfile.nutritionGoals;
  const nutritionEnergy = nutritionGoals ? macros.reduce((sum, macro) => sum + nutritionGoals[macro.key] * macro.caloriesPerGram, 0) : 0;
  const distribution = userProfile.nutritionDistribution ?? (nutritionGoals ? 'custom' : 'balanced');
  const distributionLabel = t(distribution === 'custom' ? 'privacy.person.manualNutritionGoals' : `nutritionGoals.distributions.${distribution}`);

  const recommendedBedtimeStart = formatClockTime(timeStringToDate(RECOMMENDED_BEDTIME_START), i18n.language);

  const recommendedBedtimeEnd = formatClockTime(timeStringToDate(RECOMMENDED_BEDTIME_END), i18n.language);

  React.useEffect(() => {
    if (userProfile.maxHeartRate) {
      setMaxHeartRate(userProfile.maxHeartRate);
    }
  }, [userProfile.maxHeartRate]);

  React.useEffect(() => {
    setBedtime(timeStringToDate(userProfile.bedtime ?? DEFAULT_BEDTIME));
  }, [userProfile.bedtime]);

  const handleMaxHeartRateChange = async (value: number) => {
    setMaxHeartRate(value);
    await updateUserProfile({
      maxHeartRate: value,
    });
  };

  const handleBedtimeChange = async (value: Date) => {
    setBedtime(value);
    await updateUserProfile({
      bedtime: dateToClockTime(value),
    });
  };

  return (
    <Container ref={containerRef} background="default" showBackButton>
      <View style={styles.headerRow}>
        <ThemedText type="title2">{t('privacy.person.title')}</ThemedText>
      </View>
      <ThemedText type="label" style={styles.title} uppercase>
        {t('privacy.person.title')}
      </ThemedText>
      <PersonalDetailsSettings style={styles.cardSpacing} />
      <ThemedText type="label" style={styles.title} uppercase>
        {t('privacy.person.healthNutrition')}
      </ThemedText>
      <CardLinkList
        style={styles.cardSpacing}
        rows={[
          {
            key: 'nutrition',
            iconName: 'target',
            title: t('privacy.person.nutritionGoals'),
            subtitle: distributionLabel,
            subtitleContent: nutritionGoals ? (
              <View style={styles.macroSummary}>
                {macros.map(macro => {
                  const macroLabel = t(`nutritionGoals.${macro.key}`);
                  return (
                    <View key={macro.key} style={styles.macroValue} accessible accessibilityLabel={`${macroLabel} ${nutritionGoals[macro.key]} g`}>
                      <IconSymbol name={macro.icon} size={14} color={macro.color} />
                      <ThemedText type="caption">{nutritionGoals[macro.key]} g</ThemedText>
                    </View>
                  );
                })}
              </View>
            ) : undefined,
            value: nutritionEnergy > 0 ? `${Math.round(nutritionEnergy)} kcal` : undefined,
            onPress: () => router.push('/settings/nutrition'),
          },
        ]}
      />
      <SettingsCard style={styles.cardSpacing}>
        <View
          ref={bedtimeRef}
          style={styles.bedtimeRow}
          onLayout={() => {
            if (focus === 'bedtime' && bedtimeRef.current) containerRef.current?.scrollToElement(bedtimeRef.current);
          }}
        >
          <View style={styles.labelContainer}>
            <SettingIcon size={36} iconName="moon" />
            <View style={styles.titleText}>
              <ThemedText type="title3">{t('privacy.person.bedtime')}</ThemedText>
              <ThemedText type="caption">{t('privacy.person.bedtimeDescription')}</ThemedText>
            </View>
          </View>
          <DateTimeInput value={bedtime} onChange={handleBedtimeChange} showTime buttonIcon="clock" />
        </View>
        <View style={styles.recommendedRow}>
          <View
            style={[
              styles.statusDot,
              {
                backgroundColor: colors.metricStatus.optimal,
              },
            ]}
          />
          <ThemedText type="caption">{t('privacy.person.recommendedBedtime')}</ThemedText>
          <ThemedText type="caption" style={{ color: colors.metricStatus.optimal }}>
            {recommendedBedtimeStart}–{recommendedBedtimeEnd}
          </ThemedText>
        </View>
      </SettingsCard>
      <ThemedText type="label" style={styles.title} uppercase>
        {t('privacy.person.training')}
      </ThemedText>
      <SettingsCard style={styles.cardSpacing}>
        <View style={styles.row}>
          <View style={styles.labelContainer}>
            <SettingIcon size={36} iconName="heart" />
            <ThemedText type="title3" style={styles.titleText}>
              {t('privacy.person.maxHeartRate')}
            </ThemedText>
          </View>
          <NumberStepper value={maxHeartRate} onChange={handleMaxHeartRateChange} min={120} max={230} />
        </View>
      </SettingsCard>
    </Container>
  );
}

const styles = StyleSheet.create({
  macroSummary: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 4 },
  macroValue: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  cardSpacing: {
    marginTop: 8,
    marginBottom: 16,
  },
  headerRow: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  title: {
    fontWeight: '700',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  bedtimeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 8,
  },
  labelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  titleText: {
    marginLeft: 12,
    flexShrink: 1,
  },
  recommendedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginLeft: 60,
    paddingRight: 12,
    paddingBottom: 10,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
});
