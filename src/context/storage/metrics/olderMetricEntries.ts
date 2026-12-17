import { type MetricId, metrics } from '@/locales/metrics';
import { toDateKey } from '@/utils/dateUtils';

import { isDeletedSyncedMetric } from './deletedMetricStorage';
import { getMetricSyncKey } from './metricProvenance';
import type { MetricEntry } from './metricTypes';

function sameHistory(metricId: MetricId, other: MetricId) {
  return metricId === other || (metrics[metricId].group === 'sleep' && metrics[other]?.group === 'sleep');
}

// Daily totals use the literal ISO day. Timestamped measurements may also
// be grouped by the local day in the chart. Protect both representations.
function historyDays(entry: MetricEntry) {
  const day = entry.recordedAt.slice(0, 10);
  if (entry.recordedAt.endsWith('T00:00:00.000Z')) return [day];
  return [day, toDateKey(new Date(entry.recordedAt))];
}

export function oldestMetricDay(entries: readonly MetricEntry[], metricId: MetricId) {
  let oldest: string | undefined;
  for (const entry of entries) {
    if (!sameHistory(metricId, entry.metricId)) continue;
    for (const day of historyDays(entry)) {
      if (!oldest || day < oldest) oldest = day;
    }
  }
  return oldest;
}

export function olderMetricAdditions(previous: readonly MetricEntry[], metricId: MetricId, incoming: readonly MetricEntry[]) {
  const cutoff = oldestMetricDay(previous, metricId);
  const keys = new Set(previous.map(getMetricSyncKey));
  const additions = incoming.filter(entry => {
    if (!sameHistory(metricId, entry.metricId) || isDeletedSyncedMetric(entry)) return false;
    if (cutoff && historyDays(entry).some(day => day >= cutoff)) return false;
    const key = getMetricSyncKey(entry);
    if (keys.has(key)) return false;
    keys.add(key);
    return true;
  });
  additions.sort((a, b) => Date.parse(a.recordedAt) - Date.parse(b.recordedAt));
  return additions;
}
