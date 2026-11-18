import AsyncStorage from '@react-native-async-storage/async-storage';

import { getLegacyMetricSyncKey, getMetricSyncKey } from './metricProvenance';
import type { MetricEntry } from './metricTypes';

const PREFIX = 'deletedSyncedMetric:';
const deleted = new Map<string, Set<string>>();
let resetVersion = 0;

export type MetricDeletionRange = { startDay: string; endDay: string };

function isInRange(day: string, range?: MetricDeletionRange) {
  return !day || !range || (day >= range.startDay && day <= range.endDay);
}

function cacheDeletion(key: string, day: string) {
  const dates = deleted.get(key) ?? new Set<string>();
  dates.add(day);
  deleted.set(key, dates);
}

function legacyDeletionDay(key: string) {
  try {
    const parts = JSON.parse(key);
    const timestamp = Array.isArray(parts) && (parts.length === 3 || parts[2] === 'source') ? parts[parts.length - 1] : undefined;
    if (typeof timestamp === 'number') {
      const date = new Date(timestamp);
      if (Number.isFinite(date.getTime())) return date.toISOString().slice(0, 10);
    }
  } catch {
    // Keep unrecognized legacy markers eligible.
  }
  return '';
}

export async function loadDeletedMetricKeys(range?: MetricDeletionRange) {
  const version = resetVersion;
  const keys = await AsyncStorage.getAllKeys();
  if (version !== resetVersion) return keys;
  for (const storageKey of keys) {
    if (!storageKey.startsWith(PREFIX)) continue;
    const suffix = storageKey.slice(PREFIX.length);
    const dated = /^(\d{4}-\d{2}-\d{2}):(.*)$/.exec(suffix);
    const key = dated?.[2] ?? suffix;
    const day = dated?.[1] ?? legacyDeletionDay(key);
    if (isInRange(day, range)) cacheDeletion(key, day);
  }
  return keys;
}

export async function clearDeletedMetricKeys() {
  const keys = (await AsyncStorage.getAllKeys()).filter(key => key.startsWith(PREFIX));
  if (keys.length > 0) await AsyncStorage.multiRemove(keys);
  resetVersion += 1;
  deleted.clear();
}

export function isDeletedSyncedMetric(entry: MetricEntry, range?: MetricDeletionRange) {
  const entryDay = entry.recordedAt.slice(0, 10);
  const matches = (key: string) => {
    const dates = deleted.get(key);
    if (!dates) return false;
    for (const day of dates) {
      if (range ? isInRange(day, range) : !day || day === entryDay) return true;
    }
    return false;
  };
  if (matches(getMetricSyncKey(entry)) || matches(getLegacyMetricSyncKey(entry))) return true;
  // A newly normalized day must not reintroduce a previously deleted raw sleep value.
  return (
    entry.normalizationVersion === 'sleep-v1' &&
    (entry.sourceRecords ?? []).some(record => matches(getMetricSyncKey({ ...entry, ...record, isAggregate: false, sourceRecords: undefined })))
  );
}

export function rememberDeletedMetric(entry: MetricEntry) {
  const key = getMetricSyncKey(entry);
  const day = /^\d{4}-\d{2}-\d{2}/.exec(entry.recordedAt)?.[0] ?? '';
  cacheDeletion(key, day);
  return AsyncStorage.setItem(day ? `${PREFIX}${day}:${key}` : `${PREFIX}${key}`, '1');
}
