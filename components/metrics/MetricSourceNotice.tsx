import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import Notice from '@/components/ui/Notice';
import { metricPeriodPoints, observedSourceChanges } from '@/utils/metricSourceChanges';

import type { MetricTrendPoint } from './MetricTrendChart';

type Props = {
  data: readonly MetricTrendPoint[];
  days: number;
  endDate: string;
  metricName?: string;
  includePrevious?: boolean;
};

const brands: Record<string, string> = {
  oura: 'Oura', garmin: 'Garmin', apple: 'Apple', samsung: 'Samsung', fitbit: 'Fitbit',
  polar: 'Polar', whoop: 'WHOOP', omron: 'Omron', withings: 'Withings', hume: 'Hume',
};

export default function MetricSourceNotice({ data, days, endDate, metricName, includePrevious = true }: Readonly<Props>) {
  const { t } = useTranslation('metrics');
  const { current, previous } = React.useMemo(() => {
    const { points, from } = metricPeriodPoints(data, days, endDate);
    const changes = observedSourceChanges(includePrevious ? points : points.filter(point => point.date >= from));
    return {
      current: changes.filter(change => change.firstObserved >= from),
      previous: changes.filter(change => change.firstObserved < from),
    };
  }, [data, days, endDate, includePrevious]);

  if (!current.length && !previous.length) return null;
  const label = (source: string) => brands[source] ?? t(`origins.${source}`);
  const renderChanges = (changes: typeof current, title: string) => changes.length > 0 && (
    <>
      <ThemedText type="caption">{title}</ThemedText>
      {changes.map(({ from, to, firstObserved }) => (
        <ThemedText key={firstObserved} type="caption">
          {label(from)} → {label(to)} • {firstObserved}
        </ThemedText>
      ))}
    </>
  );

  return (
    <Notice variant="info" title={metricName} style={styles.notice}>
      {renderChanges(current, t('trendChart.sourceChanged'))}
      {renderChanges(previous, t('trendChart.sourceChangedPrevious'))}
    </Notice>
  );
}

const styles = StyleSheet.create({ notice: { marginTop: -6 } });
