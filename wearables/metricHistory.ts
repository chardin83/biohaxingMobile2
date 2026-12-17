import { type MetricId, metrics } from '@/locales/metrics';
import { isDeletedSyncedMetric, loadDeletedMetricKeys } from '@/src/context/storage/metrics/deletedMetricStorage';
import { getMetricOrigin } from '@/src/context/storage/metrics/metricProvenance';
import type { MetricEntry, SampleProvenance } from '@/src/context/storage/metrics/metricTypes';
import { olderMetricAdditions, oldestMetricDay } from '@/src/context/storage/metrics/olderMetricEntries';
import { fromDateKey, toDateKey } from '@/utils/dateUtils';

import { prioritizeSyncedMetrics } from './metricSourcePriority';
import { copyProvenance } from './sampleProvenance';
import { sleepMetricEntries, sleepMetricIds } from './sleepMetricEntries';
import type { SourceId, TimeRange, WearableAdapter } from './types';

export const historyPeriods = ['days90', 'months6', 'year1', 'years2', 'all'] as const;
export type HistoryPeriod = (typeof historyPeriods)[number];

export function historyRange(period: HistoryPeriod, now = new Date()): TimeRange {
  const end = now.toISOString();
  if (period === 'all') return { start: new Date(0).toISOString(), end };
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  if (period === 'days90') {
    start.setDate(start.getDate() - 89);
  } else {
    const months = { months6: 6, year1: 12, years2: 24 }[period];
    start.setMonth(start.getMonth() - months, 1);
    const last = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate();
    start.setDate(Math.min(now.getDate(), last));
  }
  return { start: start.toISOString(), end };
}

type Sample = { source: SampleProvenance; recordedAt: string; value?: number };
type Reader = (adapter: WearableAdapter, range: TimeRange) => Promise<Sample[]>;
const midnight = (date: string) => `${date}T00:00:00.000Z`;

const readers: Partial<Record<MetricId, Reader>> = {
  resting_hr: async (adapter, range) => (await adapter.getRestingHeartRate(range)).map(source => ({
    source, recordedAt: midnight(source.date), value: source.bpm,
  })),
  vo2_max: async (adapter, range) => (await adapter.getVO2Max(range)).map(source => ({
    source, recordedAt: midnight(source.date), value: source.value,
  })),
  hrv_rmssd: async (adapter, range) => (await adapter.getHRV(range)).map(source => ({
    source, recordedAt: source.recordedAt ?? midnight(source.date), value: source.rmssdMs,
  })),
  hrv_sdnn: async (adapter, range) => (await adapter.getHRV(range)).map(source => ({
    source, recordedAt: source.recordedAt ?? midnight(source.date), value: source.sdnnMs,
  })),
  systolic_bp: async (adapter, range) => (await adapter.getBloodPressure(range)).map(source => ({
    source, recordedAt: source.recordedAt, value: source.systolic,
  })),
  diastolic_bp: async (adapter, range) => (await adapter.getBloodPressure(range)).map(source => ({
    source, recordedAt: source.recordedAt, value: source.diastolic,
  })),
  steps: async (adapter, range) => (await adapter.getStepHistory?.(range) ?? []).map(source => ({
    source, recordedAt: midnight(source.date), value: source.steps,
  })),
};

export function supportsMetricHistory(metricId: MetricId, source: SourceId) {
  if (source === 'healthkit' && metricId === 'hrv_rmssd') return false;
  if (source === 'healthconnect' && metricId === 'hrv_sdnn') return false;
  return metrics[metricId].group === 'sleep' || !!readers[metricId];
}

export function olderHistoryRange(period: HistoryPeriod, oldestDay?: string, now = new Date()) {
  const last = oldestDay ? new Date(Math.min(now.getTime(), fromDateKey(oldestDay).getTime() - 1)) : now;
  return historyRange(period, last);
}

export async function fetchMetricHistory(
  adapter: WearableAdapter,
  metricId: MetricId,
  period: HistoryPeriod,
  existing: readonly MetricEntry[]
) {
  const range = olderHistoryRange(period, oldestMetricDay(existing, metricId));
  const fetched = await readMetricHistory(adapter, metricId, period, range);
  return olderMetricAdditions(existing, metricId, fetched);
}

function sleepKey(entry: MetricEntry) {
  return `${getMetricOrigin(entry)}|${entry.recordedAt.slice(0, 10)}|${entry.metricId}`;
}

export async function fetchSleepUpdates(adapter: WearableAdapter, period: HistoryPeriod, existing: readonly MetricEntry[]) {
  const keys = new Set(existing.filter(entry =>
    sleepMetricIds.has(entry.metricId) && getMetricOrigin(entry) === adapter.source
  ).map(sleepKey));
  if (!keys.size) return [];
  const fetched = await readMetricHistory(adapter, 'sleep_duration', period, historyRange(period));
  return fetched.filter(entry => keys.has(sleepKey(entry)));
}

// Recheck against current storage so a concurrent deletion cannot be undone.
export function applySleepUpdates(previous: MetricEntry[], updates: MetricEntry[]) {
  const replacements = new Map<string, MetricEntry | null>(updates.map(entry => [sleepKey(entry), entry]));
  const updated: MetricEntry[] = [];
  for (const entry of previous) {
    const key = sleepKey(entry);
    const replacement = replacements.get(key);
    if (replacement === undefined) updated.push(entry);
    else if (replacement !== null) {
      updated.push({ ...replacement, notes: entry.notes });
      replacements.set(key, null);
    }
  }
  return updated;
}

async function readMetricHistory(adapter: WearableAdapter, metricId: MetricId, period: HistoryPeriod, range: TimeRange) {
  if (!supportsMetricHistory(metricId, adapter.source)) throw new Error('Unsupported history');
  const startDay = toDateKey(new Date(range.start));
  const endDay = toDateKey(new Date(range.end));
  await loadDeletedMetricKeys();
  if (metrics[metricId].group === 'sleep') {
    // Include the evening before the first wake date so the first night is complete.
    const start = new Date(range.start);
    if (period !== 'all') start.setDate(start.getDate() - 1);
    const sleep = await adapter.getSleep({ start: start.toISOString(), end: range.end });
    return sleep
      .filter(night => night.date >= startDay && night.date <= endDay)
      .flatMap(sleepMetricEntries)
      .filter(entry => !isDeletedSyncedMetric(entry));
  }
  const read = readers[metricId];
  if (!read) throw new Error('Unsupported history');
  const samples = await read(adapter, range);
  const entries: MetricEntry[] = [];
  for (const { source, recordedAt, value } of samples) {
    if (value == null || !Number.isFinite(value) || !Number.isFinite(Date.parse(recordedAt))) continue;
    const day = recordedAt.endsWith('T00:00:00.000Z') ? recordedAt.slice(0, 10) : toDateKey(new Date(recordedAt));
    if (day < startDay || day > endDay) continue;
    const entry: MetricEntry = {
      metricId, recordedAt, value, unit: metrics[metricId].canonicalUnit, origin: adapter.source, ...copyProvenance(source),
    };
    if (!isDeletedSyncedMetric(entry)) entries.push(entry);
  }
  return prioritizeSyncedMetrics(entries);
}
