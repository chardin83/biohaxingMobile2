import { rememberDeletedMetric } from '@/app/context/storage/metrics/deletedMetricStorage';
import { getUserProfile } from '@/app/context/storage/userProfile/userProfileStore';

import { syncWearableMetricsToStorage } from '../syncMetricsToStorage';
import { type HRVSummary, type WearableAdapter } from '../types';

jest.mock('@/app/context/storage/userProfile/userProfileStore', () => ({
  getUserProfile: jest.fn(),
}));

const createAdapter = (hrvs: HRVSummary[]): WearableAdapter => ({
  source: hrvs[0]?.source ?? 'healthconnect',
  hasPermission: jest.fn().mockResolvedValue(true),
  getStatus: jest.fn().mockResolvedValue({ state: 'connected', source: 'healthconnect' }),
  getSleep: jest.fn().mockResolvedValue([]),
  getVO2Max: jest.fn().mockResolvedValue([]),
  getDailyActivity: jest.fn().mockResolvedValue([]),
  getHRV: jest.fn().mockResolvedValue(hrvs),
  getRestingHeartRate: jest.fn().mockResolvedValue([]),
  getBloodPressure: jest.fn().mockResolvedValue([]),
});

it('saves Android step totals as visible measurements', async () => {
  const adapter = createAdapter([]);
  jest.mocked(adapter.getDailyActivity).mockResolvedValue([{ source: 'healthconnect', date: '2026-11-18', steps: 1250 }]);
  const upsert = jest.fn();

  const result = await syncWearableMetricsToStorage(adapter, upsert);

  expect(upsert.mock.lastCall?.[0]).toEqual([expect.objectContaining({ metricId: 'steps', value: 1250, unit: 'count', origin: 'healthconnect' })]);
  expect(result.entryCount).toBe(1);
});

it('keeps the Android read range within 30 days when Health Connect is empty', async () => {
  jest.useFakeTimers().setSystemTime(new Date('2026-11-18T14:30:00Z'));
  try {
    const adapter = createAdapter([]);
    const upsert = jest.fn();

    await expect(syncWearableMetricsToStorage(adapter, upsert)).resolves.toMatchObject({ entryCount: 0 });
    expect(adapter.getSleep).toHaveBeenCalledWith({ start: '2026-10-19T14:30:00.000Z', end: '2026-11-18T14:30:00.000Z' });
    expect(upsert.mock.lastCall?.[0]).toEqual([]);
  } finally {
    jest.useRealTimers();
  }
});

describe('HRV metric sync', () => {
  it('reports the native read error when Health Connect imports nothing', async () => {
    const adapter = createAdapter([]);
    jest.mocked(adapter.getSleep).mockRejectedValue(new Error('Health Connect provider disconnected'));
    const warning = jest.spyOn(console, 'warn').mockImplementation(() => undefined);

    try {
      await expect(syncWearableMetricsToStorage(adapter, jest.fn())).rejects.toThrow('Sleep · Health Connect provider disconnected');
    } finally {
      warning.mockRestore();
    }
  });

  it.each([
    { source: 'healthconnect', date: '2026-10-05', rmssdMs: 42 },
    { source: 'healthkit', date: '2026-10-05', sdnnMs: 55 },
  ] satisfies HRVSummary[])('stores HRV from $source', async summary => {
    const upsert = jest.fn();

    await syncWearableMetricsToStorage(createAdapter([summary]), upsert);

    expect(upsert.mock.lastCall?.[0]).toEqual([
      expect.objectContaining({
        metricId: summary.rmssdMs !== undefined ? 'hrv_rmssd' : 'hrv_sdnn',
        value: summary.rmssdMs ?? summary.sdnnMs,
        unit: 'ms',
        recordedAt: '2026-10-05T00:00:00.000Z',
      }),
    ]);
  });

  it('stores both formats separately when both are provided', async () => {
    const upsert = jest.fn();
    await syncWearableMetricsToStorage(createAdapter([{ source: 'mock', date: '2026-10-05', rmssdMs: 42, sdnnMs: 55 }]), upsert);
    expect(upsert.mock.lastCall?.[0]).toEqual([
      expect.objectContaining({ metricId: 'hrv_rmssd', value: 42 }),
      expect.objectContaining({ metricId: 'hrv_sdnn', value: 55 }),
    ]);
  });

  it('preserves every five-minute HRV measurement and its original timestamp', async () => {
    const upsert = jest.fn();
    const samples: HRVSummary[] = Array.from({ length: 288 }, (_, index) => ({
      source: 'healthconnect',
      date: '2026-10-05',
      recordedAt: new Date(Date.UTC(2026, 9, 5, 0, index * 5)).toISOString(),
      rmssdMs: 40 + index,
    }));
    await syncWearableMetricsToStorage(createAdapter(samples), upsert);
    const entries = upsert.mock.calls[0][0];
    expect(entries).toHaveLength(288);
    expect(new Set(entries.map((entry: { recordedAt: string }) => entry.recordedAt)).size).toBe(288);
    expect(entries[0]).toEqual(expect.objectContaining({ metricId: 'hrv_rmssd', recordedAt: samples[0].recordedAt, value: 40 }));
    expect(entries[287]).toEqual(expect.objectContaining({ recordedAt: samples[287].recordedAt, value: 327 }));
  });

  it('skips missing and non-finite HRV values', async () => {
    const upsert = jest.fn();
    const summaries: HRVSummary[] = [
      { source: 'healthconnect', date: '2026-10-05' },
      { source: 'healthconnect', date: '2026-10-05', rmssdMs: NaN },
      { source: 'healthkit', date: '2026-10-05', sdnnMs: Infinity },
    ];

    await syncWearableMetricsToStorage(createAdapter(summaries), upsert);

    expect(upsert.mock.lastCall?.[0]).toEqual([]);
  });
});

it('does not import a deleted Health measurement again, even when its value changes', async () => {
  const date = new Date().toISOString().slice(0, 10);
  await rememberDeletedMetric({ metricId: 'hrv_sdnn', value: 40, unit: 'ms', recordedAt: `${date}T00:00:00Z`, origin: 'healthkit' });
  const upsert = jest.fn();
  await syncWearableMetricsToStorage(createAdapter([{ source: 'healthkit', date, sdnnMs: 55 }]), upsert);
  expect(upsert.mock.lastCall?.[0]).toEqual([]);
});

it('persists the original source and record ID for each HRV sample', async () => {
  const upsert = jest.fn();
  await syncWearableMetricsToStorage(createAdapter([
    { source: 'healthconnect', date: '2026-10-12', recordedAt: '2026-10-12T12:00:00Z', rmssdMs: 40, sourceId: 'app-a', sourceRecordId: 'first' },
    { source: 'healthconnect', date: '2026-10-12', recordedAt: '2026-10-12T12:00:00Z', rmssdMs: 50, sourceId: 'app-a', sourceRecordId: 'second' },
  ]), upsert);
  expect(upsert.mock.calls[0][0]).toEqual([
    expect.objectContaining({ origin: 'healthconnect', sourceId: 'app-a', sourceRecordId: 'first', provenanceVersion: 1 }),
    expect.objectContaining({ origin: 'healthconnect', sourceId: 'app-a', sourceRecordId: 'second', provenanceVersion: 1 }),
  ]);
});

it('blocks only the deleted original record while preserving another source at the same time', async () => {
  const date = new Date().toISOString().slice(0, 10);
  await rememberDeletedMetric({ metricId: 'hrv_rmssd', origin: 'healthconnect', sourceId: 'app-a', sourceRecordId: 'blocked', unit: 'ms', value: 40, recordedAt: `${date}T12:00:00Z` });
  const upsert = jest.fn();
  await syncWearableMetricsToStorage(createAdapter([
    { source: 'healthconnect', date, recordedAt: `${date}T12:05:00Z`, rmssdMs: 45, sourceId: 'app-a', sourceRecordId: 'blocked' },
    { source: 'healthconnect', date, recordedAt: `${date}T12:00:00Z`, rmssdMs: 50, sourceId: 'app-b', sourceRecordId: 'keep' },
  ]), upsert);
  expect(upsert.mock.calls[0][0]).toEqual([expect.objectContaining({ sourceId: 'app-b', sourceRecordId: 'keep' })]);
});

it('syncs exercise before bedtime as lifestyle answers using the configured bedtime', async () => {
  const adapter = createAdapter([]);
  const beforeBedtime = new Date(2026, 9, 20, 18, 0).toISOString();
  const afterBedtime = new Date(2026, 9, 21, 22, 30).toISOString();
  const tooEarly = new Date(2026, 9, 24, 17, 59).toISOString();
  jest.mocked(getUserProfile).mockResolvedValueOnce({ bedtime: '22:00' });
  jest.mocked(adapter.getDailyActivity).mockResolvedValue([
    { source: 'healthconnect', date: '2026-10-20', lastIntenseExerciseAt: beforeBedtime },
    { source: 'healthconnect', date: '2026-10-21', lastIntenseExerciseAt: afterBedtime },
    { source: 'healthconnect', date: '2026-10-22', activeMinutes: 60 },
    { source: 'healthconnect', date: '2026-10-23', lastIntenseExerciseAt: 'invalid' },
    { source: 'healthconnect', date: '2026-10-24', lastIntenseExerciseAt: tooEarly },
  ]);
  const upsertMetrics = jest.fn();
  const syncLifestyle = jest.fn().mockResolvedValue(undefined);

  await syncWearableMetricsToStorage(adapter, upsertMetrics, 30, jest.fn(), syncLifestyle);

  expect(syncLifestyle).toHaveBeenCalledWith([
    { date: '2026-10-20', value: true, recordedAt: beforeBedtime },
    { date: '2026-10-21', value: false, recordedAt: afterBedtime },
    { date: '2026-10-24', value: false, recordedAt: tooEarly },
  ]);
  expect(upsertMetrics.mock.calls[0][0]).toEqual([]);
});

it('syncs workouts to the training log without a target and derives active minutes there', async () => {
  const adapter = createAdapter([]);
  jest.mocked(adapter.getDailyActivity).mockResolvedValue([{
    source: 'healthconnect', date: '2026-10-20', activeMinutes: 60, intensityMinutes: 15,
    workouts: [{ source: 'healthconnect', sourceRecordId: 'session-1', highIntensityMinutes: 3, intensityMinutes: 15, sourceId: 'com.garmin.connect', startTime: '2026-10-20T10:00:00Z', endTime: '2026-10-20T11:00:00Z', activityType: 'running' }],
  }]);
  const metrics = jest.fn();
  const training = jest.fn();
  await syncWearableMetricsToStorage(adapter, metrics, 30, training);
  expect(training).toHaveBeenCalledWith([expect.objectContaining({ origin: 'healthconnect', sourceRecordId: 'session-1', durationMinutes: 60, highIntensityMinutes: 3, intensityMinutes: 15, activityType: 'running' })]);
  expect(metrics.mock.calls[0][0].some((entry: { metricId: string }) => entry.metricId === 'active_minutes' || entry.metricId === 'intensity_minutes')).toBe(false);
});
