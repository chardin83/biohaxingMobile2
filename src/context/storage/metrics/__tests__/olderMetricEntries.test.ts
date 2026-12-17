import type { MetricEntry } from '../metricTypes';
import { olderMetricAdditions } from '../olderMetricEntries';

const saved: MetricEntry = {
  metricId: 'deep_sleep', recordedAt: '2026-11-01T00:00:00.000Z', value: 52, unit: 'min',
  origin: 'healthkit', sourceName: 'Garmin', sourceRecordId: 'saved',
};

it('rechecks the latest saved data when the import completes and rejects duplicate records', () => {
  const older = { ...saved, recordedAt: '2026-10-10T00:00:00.000Z', sourceRecordId: 'older' };
  const incoming = [
    { ...saved, sourceName: 'Oura', value: 91, sourceRecordId: 'other' },
    { ...saved, recordedAt: '2026-10-09T00:00:00.000Z' },
    { ...older, metricId: 'resting_hr' as const },
    older, older,
  ];
  expect(olderMetricAdditions([saved], 'deep_sleep', incoming)).toEqual([older]);
  expect(olderMetricAdditions([older, saved], 'deep_sleep', incoming)).toEqual([]);
});

it('protects manually entered sleep dates across the entire sleep group', () => {
  const manual: MetricEntry = { ...saved, origin: 'manual', metricId: 'sleep_wake', recordedAt: '2026-11-01T07:10:00.000Z' };
  expect(olderMetricAdditions([manual], 'deep_sleep', [saved])).toEqual([]);
});
