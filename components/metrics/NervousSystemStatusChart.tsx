import BottomSheet from '@gorhom/bottom-sheet';
import { useTheme } from 'expo-router/react-navigation';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { globalStyles } from '@/src/theme/globalStyles';
import { MetricValuesBottomSheet } from '@/components/sections/metrics/MetricValuesBottomSheet';
import { ThemedText } from '@/components/ThemedText';
import { Card } from '@/components/ui/Card';
import { useHRVTrendSelector } from '@/hooks/useHRVTrendSelector';

import { HRVMetric } from './HRVMetric';
import { type NervousMetricKey, useMetricConfig } from './metricChartConfig';
import { MetricTrendChart } from './MetricTrendChart';
import { RecoveryStatusMetric } from './RecoveryStatusMetric';
import { RecoveryTrendChart } from './RecoveryTrendChart';
import { RestingHRMetric } from './RestingHRMetric';

export function NervousSystemStatusChart() {
  const [recoverySelected, setRecoverySelected] = React.useState(false);
  const hrvTrend = useHRVTrendSelector();
  const { colors } = useTheme();
  const { t } = useTranslation();

  const [selectedMetric, setSelectedMetric] = React.useState<NervousMetricKey | null>(null);

  const isHRVSelected = selectedMetric === 'hrv_rmssd' || selectedMetric === 'hrv_sdnn';
  const toggleHRV = () => {
    setRecoverySelected(false);
    setSelectedMetric(isHRVSelected ? null : hrvTrend.metricId);
  };
  const hrvSelector = {
    ...hrvTrend.seriesSelector,
    onChange: (value: string) => {
      if (value !== 'hrv_rmssd' && value !== 'hrv_sdnn') return;
      hrvTrend.seriesSelector.onChange(value);
      setSelectedMetric(value);
    },
  };

  const metricValuesBottomSheetRef = React.useRef<BottomSheet>(null);

  const toggleMetric = React.useCallback((metric: NervousMetricKey) => {
    setRecoverySelected(false);
    setSelectedMetric(current => (current === metric ? null : metric));
  }, []);

  const openMetricValuesTable = React.useCallback(() => {
    metricValuesBottomSheetRef.current?.snapToIndex(1);
  }, []);

  const selectedConfig = useMetricConfig({ metricId: selectedMetric });

  let explainer = t('nervousTrendsChart.explainer');
  if (recoverySelected) {
    explainer = t('nervousTrendsChart.explainers.recovery');
  } else if (selectedMetric) {
    explainer = t(`nervousTrendsChart.explainers.${isHRVSelected ? 'hrv' : selectedMetric}`, { defaultValue: explainer });
  }

  return (
    <>
      <Card title={t('areas:nervousSystem.autonomicNervousSystem.title')}>
        <View style={globalStyles.row}>
          <HRVMetric onPress={toggleHRV} isSelected={isHRVSelected} />
        </View>

        <View style={[globalStyles.row, globalStyles.marginTop16]}>
          <RestingHRMetric showDivider onPress={() => toggleMetric('resting_hr')} isSelected={selectedMetric === 'resting_hr'} />

          <RecoveryStatusMetric
            isSelected={recoverySelected}
            onPress={() => {
              setSelectedMetric(null);
              setRecoverySelected(current => !current);
            }}
          />
        </View>

        {recoverySelected && <RecoveryTrendChart />}

        {selectedConfig && (
          <MetricTrendChart
            seriesSelector={isHRVSelected ? hrvSelector : undefined}
            data={selectedConfig.data}
            metricName={selectedConfig.metricName}
            unit={selectedConfig.unit}
            accentColor={selectedConfig.accentColor}
            daysToShow={selectedConfig.daysToShow}
            valueFormatter={selectedConfig.valueFormatter}
            xAxisLabelFormatter={selectedConfig.xAxisLabelFormatter}
            referenceLines={selectedConfig.referenceLines}
            onViewRegisteredValues={openMetricValuesTable}
          />
        )}

        <ThemedText
          type="explainer"
          style={[
            globalStyles.explainer,
            {
              borderColor: colors.borderLight,
            },
          ]}
        >
          {explainer}
        </ThemedText>
      </Card>

      <MetricValuesBottomSheet
        bottomSheetRef={metricValuesBottomSheetRef}
        metricId={selectedMetric}
        metricName={selectedConfig?.metricName}
      />
    </>
  );
}
