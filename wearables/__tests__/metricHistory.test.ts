import { rememberDeletedMetric } from '@/src/context/storage/metrics/deletedMetricStorage';
import { toDateKey } from '@/utils/dateUtils';

import { applySleepUpdates, fetchMetricHistory, fetchSleepUpdates, historyRange } from '../metricHistory';
import { reconcileSyncedMetrics } from '../reconcileSyncedMetrics';
import type { SleepSummary, WearableAdapter } from '../types';

const night: SleepSummary = {
  source: 'healthkit',
  date: '2026-03-30',
  durationMinutes: 460,
  startTime: '2026-03-29T22:30:00',
  endTime: '2026-03-30T06:30:00',
  stages: { deepMinutes: 55, remMinutes: 95 },
  sourceName: 'Oura',
  normalizationVersion: 'sleep-v1',
  isAggregate: true,
};

const adapter: WearableAdapter = {
  source: 'healthkit',
  hasPermission: jest.fn(),
  getStatus: jest.fn(),
  getSleep: jest.fn(),
  getHRV: jest.fn(),
  getDailyActivity: jest.fn(),
  getVO2Max: jest.fn(),
  getRestingHeartRate: jest.fn(),
  getBloodPressure: jest.fn(),
};

beforeEach(() => {
  jest.useFakeTimers().setSystemTime(new Date(2026, 2, 31, 12));
  jest.clearAllMocks();
});
afterEach(() => {
  jest.useRealTimers();
});

it.each([
  ['days90', '2026-01-01'],
  ['months6', '2025-09-30'],
  ['year1', '2025-03-31'],
  ['years2', '2024-03-31'],
] as const)('uses calendar dates for %s', (period, start) => {
  expect(toDateKey(new Date(historyRange(period).start))).toBe(start);
});

it.each(['deep_sleep', 'sleep_duration', 'rem_sleep', 'sleep_bedtime', 'sleep_wake', 'sleep_quality', 'sleep_latency'] as const)(
  'fetches all available sleep measurements together from %s',
  async id => {
    jest.mocked(adapter.getSleep).mockResolvedValueOnce([night, { ...night, date: '2025-12-31' }]);
    const entries = await fetchMetricHistory(adapter, id, 'days90', []);
    expect(adapter.getSleep).toHaveBeenCalledTimes(1);
    expect(adapter.getDailyActivity).not.toHaveBeenCalled();
    expect(adapter.getHRV).not.toHaveBeenCalled();
    expect(entries).toHaveLength(5);
    expect(Object.fromEntries(entries.map(entry => [entry.metricId, entry.value]))).toEqual({
      sleep_duration: 460,
      deep_sleep: 55,
      rem_sleep: 95,
      sleep_bedtime: 1350,
      sleep_wake: 390,
    });
    expect(entries.every(entry => entry.sourceName === 'Oura' && entry.recordedAt.startsWith(night.date))).toBe(true);
    const manual = { ...entries[0], origin: 'manual' as const };
    expect(reconcileSyncedMetrics([...entries, manual], entries)).toEqual([manual]);
  }
);

it('skips missing stages and previously deleted measurements in all history', async () => {
  const older = { ...night, date: '2017-01-01', stages: undefined };
  await rememberDeletedMetric({ metricId: 'sleep_duration', value: 460, unit: 'min', origin: 'healthkit', recordedAt: '2017-01-01T00:00:00.000Z' });
  jest.mocked(adapter.getSleep).mockResolvedValueOnce([older]);
  const entries = await fetchMetricHistory(adapter, 'deep_sleep', 'all', []);
  expect(entries.map(entry => entry.metricId)).toEqual(['sleep_bedtime', 'sleep_wake']);
});

it('limits non-sleep requests to the requested metric', async () => {
  jest.mocked(adapter.getBloodPressure).mockResolvedValueOnce([{ recordedAt: '2026-03-24T11:00:00Z', systolic: 120, diastolic: 80 }]);
  const entries = await fetchMetricHistory(adapter, 'systolic_bp', 'year1', []);
  expect(entries.map(entry => entry.metricId)).toEqual(['systolic_bp']);
  expect(adapter.getSleep).not.toHaveBeenCalled();
});

it('stops before the first saved night and ignores overlapping and later November nights', async () => {
  jest.setSystemTime(new Date(2026, 11, 16, 12));
  const saved = {
    metricId: 'sleep_duration',
    recordedAt: '2026-11-01T00:00:00.000Z',
    value: 415,
    unit: 'min',
    sourceName: 'Garmin',
    origin: 'healthkit',
  } as const;
  jest.mocked(adapter.getSleep).mockResolvedValueOnce([
    { ...night, date: '2026-10-31' },
    { ...night, date: '2026-11-01' },
    { ...night, date: '2026-11-10' },
  ]);
  const additions = await fetchMetricHistory(adapter, 'deep_sleep', 'days90', [saved]);
  const range = jest.mocked(adapter.getSleep).mock.calls[0][0];
  expect(new Date(range.end)).toEqual(new Date(2026, 10, 1, 0, 0, 0, -1));
  expect(toDateKey(new Date(range.start))).toBe('2026-08-02');
  expect(additions).toHaveLength(5);
  expect(additions.every(entry => entry.recordedAt.startsWith('2026-10-31'))).toBe(true);
});

it('never returns previously saved days on an all-history repeat', async () => {
  jest.mocked(adapter.getSleep).mockResolvedValue([night]);
  const first = await fetchMetricHistory(adapter, 'deep_sleep', 'all', []);
  expect(first).toHaveLength(5);
  expect(await fetchMetricHistory(adapter, 'rem_sleep', 'all', first)).toEqual([]);
});

it('updates matching imported values within the period ending today and preserves missing and manual values', async () => {
  const saved = { metricId: 'deep_sleep', value: 42, unit: 'min', origin: 'healthkit', recordedAt: '2026-03-30T00:00:00.000Z' } as const;
  const manual = { ...saved, origin: 'manual' } as const;
  const missing = { ...saved, recordedAt: '2026-03-29T00:00:00.000Z' };
  const old = { ...saved, recordedAt: '2025-12-30T00:00:00.000Z' };
  const previous = [saved, manual, missing, old];
  jest.mocked(adapter.getSleep).mockResolvedValueOnce([night, { ...night, date: '2025-12-30' }]);
  const updates = await fetchSleepUpdates(adapter, 'days90', previous);
  expect(updates).toHaveLength(1);
  expect(applySleepUpdates(previous, updates)).toEqual([expect.objectContaining({ value: 55 }), manual, missing, old]);
  expect(applySleepUpdates([manual], updates)).toEqual([manual]);
});
