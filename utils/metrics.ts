import type { MetricTrendPoint } from '@/components/metrics/MetricTrendChart';
import type { MetricEntry, SampleProvenance } from '@/src/context/storage/metrics/metricTypes';
import { metricSourceLabels } from '@/wearables/metricSourcePriority';

import type { MetricTranslator } from './translateMetricUnit';

/**
 * Bygger trenddata för valfritt metricId, grupperat per dag.
 * @param entries Array av metric-entries (från getMetricHistory)
 * @param transformValue (valfri) funktion för att transformera värdet
 */
export function buildTrendData(
  entries: (Pick<MetricEntry, 'recordedAt' | 'value' | 'unit' | 'origin'> & SampleProvenance)[],
  transformValue?: (value: number, unit: string) => number
): MetricTrendPoint[] {
  const byDate = new Map<string, MetricTrendPoint>();

  entries.forEach(entry => {
    const date = entry.recordedAt.slice(0, 10);
    byDate.set(date, {
      date,
      sources: metricSourceLabels(entry),
      value: transformValue ? transformValue(entry.value, entry.unit) : entry.value,
    });
  });

  return Array.from(byDate.values());
}

export const getUnitLabel = (unit: string, t: MetricTranslator) => {
  return t(`metrics:units.${unit}`, {
    defaultValue: unit,
  });
};

export const getUnitLabelShort = (unit: string, t: MetricTranslator) => {
  if (unit === 'hours') {
    return t(`metrics:units.hours_short`);
  } else if (unit === 'minutes') {
    return t(`metrics:units.min`);
  }
  return t(`metrics:units.${unit}`);
};
