import type { MetricEntry } from '@/src/context/storage/metrics/metricTypes';

import { copyProvenance } from './sampleProvenance';
import type { SleepSummary } from './types';

export const sleepMetricIds = new Set<MetricEntry['metricId']>(['sleep_duration', 'deep_sleep', 'rem_sleep', 'sleep_bedtime', 'sleep_wake']);

function clockMinutes(time?: string) {
  if (!time) return undefined;
  const date = new Date(time);
  return date.getHours() * 60 + date.getMinutes();
}

export function sleepMetricEntries(sleep: SleepSummary): MetricEntry[] {
  const values = [
    ['sleep_duration', sleep.durationMinutes, 'min'],
    ['deep_sleep', sleep.stages?.deepMinutes, 'min'],
    ['rem_sleep', sleep.stages?.remMinutes, 'min'],
    ['sleep_bedtime', clockMinutes(sleep.startTime), 'min_from_midnight'],
    ['sleep_wake', clockMinutes(sleep.endTime), 'min_from_midnight'],
  ] as const;
  const entries: MetricEntry[] = [];
  for (const [metricId, value, unit] of values) {
    if (value === undefined || !Number.isFinite(value)) continue;
    entries.push({
      metricId,
      value,
      unit,
      recordedAt: `${sleep.date}T00:00:00.000Z`,
      origin: sleep.source,
      ...copyProvenance(sleep),
    });
  }
  return entries;
}
