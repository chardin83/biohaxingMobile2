import type { MetricEntry } from '@/src/context/storage/metrics/metricTypes';

import { normalizeSleep, type SleepInterval, type SleepState } from '../normalizeSleep';
import { reconcileSyncedMetrics } from '../reconcileSyncedMetrics';

const interval = (sourceId: string, start: string, end: string, state: SleepState = 'asleep', id = `${sourceId}-${start}`): SleepInterval => ({
  sourceId, sourceRecordId: id, startTime: `2026-10-20T${start}:00Z`, endTime: `2026-10-20T${end}:00Z`, state, provenanceVersion: 1,
});

it('does not double-count the same night from two sources and is independent of import order', () => {
  const inputs = [interval('a', '00:00', '08:00'), interval('b', '00:00', '08:00')];
  const days = normalizeSleep(inputs, 'healthkit');
  expect(days[0].durationMinutes).toBe(480);
  expect(days[0].sourceId).toBe('a');
  expect(normalizeSleep([...inputs].reverse(), 'healthkit')).toEqual(days);
});

it('takes total sleep, deep and REM from the same selected source', () => {
  const days = normalizeSleep([
    interval('com.garmin.connect', '00:00', '08:00'),
    interval('com.ouraring.oura', '00:00', '02:00', 'deep'), interval('com.ouraring.oura', '02:00', '04:00', 'rem'),
    interval('com.ouraring.oura', '04:00', '07:00', 'light'), interval('com.ouraring.oura', '07:00', '08:00', 'awake'),
  ], 'healthkit');
  expect(days[0]).toMatchObject({ sourceId: 'com.ouraring.oura', durationMinutes: 420, stages: { deepMinutes: 120, remMinutes: 120, lightMinutes: 180, awakeMinutes: 60 } });
  expect(days[0].sourceRecords?.every(record => record.sourceId === 'com.ouraring.oura')).toBe(true);
});

it('uses Health Connect contributing sources before its automatic detail preference', () => {
  const inputs = [interval('preferred', '00:00', '08:00'), interval('detailed', '00:00', '08:00', 'deep')];
  const preferred = new Map([[String(Date.parse(inputs[0].startTime)), ['preferred']]]);
  const days = normalizeSleep(inputs, 'healthconnect', preferred);
  expect(days[0].sourceId).toBe('preferred');
  expect(days[0].durationMinutes).toBe(480);
  expect(days[0].stages).toBeUndefined();
});

it('never counts in-bed or awake intervals as sleep or invents unknown sleep stages', () => {
  const days = normalizeSleep([interval('a', '00:00', '09:00', 'inBed'), interval('a', '01:00', '08:00'), interval('a', '03:00', '04:00', 'awake')], 'healthkit');
  expect(days[0].durationMinutes).toBe(360);
  expect(days[0].stages).toBeUndefined();
});

it('resolves overlapping stages within one source without counting a minute twice', () => {
  const days = normalizeSleep([interval('a', '00:00', '08:00'), interval('a', '00:00', '03:00', 'deep'), interval('a', '02:00', '04:00', 'rem')], 'healthkit');
  const { deepMinutes = 0, remMinutes = 0, lightMinutes = 0 } = days[0].stages!;
  expect(days[0].durationMinutes).toBe(480);
  expect(deepMinutes + remMinutes + lightMinutes).toBeLessThanOrEqual(480);
});

it('sums a separate nap and overnight sleep into one daily value', () => {
  const days = normalizeSleep([interval('a', '00:00', '08:00'), interval('b', '14:00', '15:00')], 'healthconnect');
  expect(days).toHaveLength(1);
  expect(days[0].durationMinutes).toBe(540);
  expect(days[0].sourceRecords).toHaveLength(2);
});

it('keeps non-overlapping periods from different sources even when close together', () => {
  const days = normalizeSleep([interval('a', '06:00', '07:00'), interval('b', '07:30', '08:00')], 'healthconnect');
  expect(days[0].durationMinutes).toBe(90);
});

it('omits invalid, in-bed-only and unknown-only samples', () => {
  expect(normalizeSleep([interval('a', '08:00', '01:00'), interval('a', '00:00', '08:00', 'inBed'), interval('a', '00:00', '08:00', 'unknown')], 'healthkit')).toEqual([]);
});

it('replaces earlier per-source sleep metrics while preserving manual entries and other dates', () => {
  const old: MetricEntry = { metricId: 'sleep_duration', origin: 'healthconnect', value: 480, unit: 'min', recordedAt: '2026-10-20T00:00:00Z', sourceRecordId: 'old' };
  const manual = { ...old, origin: 'manual' as const };
  const otherDay = { ...old, recordedAt: '2026-10-19T00:00:00Z' };
  const incoming: MetricEntry = { ...old, isAggregate: true, normalizationVersion: 'sleep-v1', sourceRecordId: undefined };
  expect(reconcileSyncedMetrics([old, manual, otherDay], [incoming])).toEqual([manual, otherDay]);
});

it('assigns an overnight sleep to its wake date without losing the pre-midnight stages', () => {
  const inputs: SleepInterval[] = [
    { ...interval('a', '00:00', '02:00', 'deep'), startTime: '2026-10-19T22:00:00Z', endTime: '2026-10-20T00:00:00Z' },
    interval('a', '00:00', '02:00', 'rem'), interval('a', '02:00', '06:00', 'light'),
  ];
  expect(normalizeSleep(inputs, 'healthkit')[0]).toMatchObject({ date: '2026-10-20', durationMinutes: 480, stages: { deepMinutes: 120, remMinutes: 120, lightMinutes: 240 } });
});

it('uses whole Oura samples across a night and preserves a nearby nap', () => {
  const oura = 'com.ouraring.oura';
  const samples = [
    interval(oura, '00:00', '01:03', 'deep', 'first'),
    interval(oura, '01:03', '07:00', 'light', 'second'),
    interval(oura, '00:01', '01:04', 'deep', 'other'),
    interval(oura, '01:04', '06:50', 'rem', 'other-end'),
    interval(oura, '07:30', '07:45', 'light', 'nap'),
  ];
  const result = normalizeSleep(samples, 'healthkit');
  expect(result[0]).toMatchObject({ durationMinutes: 435, stages: { deepMinutes: 63, lightMinutes: 372, remMinutes: 0 } });
  expect(result[0].sourceRecords?.map(record => record.sourceRecordId)).toEqual(['first', 'second', 'nap']);
  expect(normalizeSleep(samples.map(item => ({ ...item, syncVersion: 1 })), 'healthkit')).toEqual(result);
  expect(normalizeSleep([...samples].reverse(), 'healthkit')).toEqual(result);
});

it('uses the original resolver for ambiguous Oura chains and partial overlaps', () => {
  const oura = 'com.ouraring.oura';
  const samples = [
    interval(oura, '00:00', '01:00', 'light'),
    interval(oura, '00:00', '00:30', 'deep'),
    interval(oura, '00:30', '01:00', 'rem'),
  ];
  expect(normalizeSleep(samples, 'healthkit')[0].stages).toMatchObject({ deepMinutes: 30, remMinutes: 30 });
  expect(normalizeSleep(samples, 'healthconnect')[0].stages?.deepMinutes).toBe(30);
  const partial = [samples[0], interval(oura, '00:45', '01:30', 'rem')];
  expect(normalizeSleep(partial, 'healthkit')[0].durationMinutes).toBe(90);
});

it('prioritizes the latest Oura version across stages only for the time it covers', () => {
  const oura = 'com.ouraring.oura';
  const samples = [
    { ...interval(oura, '00:00', '01:00', 'awake', 'a'), syncVersion: 2 },
    { ...interval(oura, '01:00', '07:00', 'deep', 'b'), syncVersion: 2 },
    { ...interval(oura, '00:15', '01:15', 'light', 'c'), syncVersion: 10 },
    { ...interval(oura, '01:15', '02:15', 'rem', 'd'), syncVersion: 10 },
    { ...interval(oura, '02:15', '03:15', 'deep', 'e'), syncVersion: 10 },
    { ...interval(oura, '03:15', '04:15', 'awake', 'f'), syncVersion: 10 },
    { ...interval(oura, '04:15', '05:15', 'asleep', 'g'), syncVersion: 10 },
  ];
  const result = normalizeSleep(samples, 'healthkit');
  expect(result[0]).toMatchObject({
    durationMinutes: 345, stages: { deepMinutes: 165, remMinutes: 60, lightMinutes: 60, awakeMinutes: 75 },
  });
  expect(normalizeSleep([...samples].reverse(), 'healthkit')).toEqual(result);
});

it('retains the original rules for equal versions or unversioned Garmin records', () => {
  const base = interval('com.garmin.connect', '00:00', '02:00', 'light');
  const awake = interval('com.garmin.connect', '00:30', '00:45', 'awake');
  for (const syncVersion of [undefined, 0]) {
    const samples = [{ ...base, syncVersion }, { ...awake, syncVersion }];
    expect(normalizeSleep(samples, 'healthkit')[0].durationMinutes).toBe(105);
  }
  expect(normalizeSleep([{ ...base, syncVersion: 3 }, awake], 'healthkit')[0].durationMinutes).toBe(105);
});

it.each([
  ['4.9', '4.10', undefined, undefined, 60],
  ['2610011517', '2611100442', 7, 7, 60],
  ['4.9', '4.10', 10, 7, 0],
  ['4.9', '4.10', undefined, 7, 60],
  ['4.9', '4.9.0', undefined, undefined, 0],
  ['4.9', '4.10-beta', undefined, undefined, 0],
  [undefined, '4.10', undefined, undefined, 0],
  ['123456', '4.10', undefined, undefined, 0],
] as const)('uses comparable app versions %s and %s after sync versions %s and %s', (a, b, x, y, expected) => {
  const samples = [
    { ...interval('com.garmin.connect', '00:00', '01:00', 'awake'), appVersion: a, syncVersion: x },
    { ...interval('com.garmin.connect', '00:00', '01:00', 'rem'), appVersion: b, syncVersion: y },
  ];
  expect(normalizeSleep(samples, 'healthkit')[0]?.stages?.remMinutes ?? 0).toBe(expected);
});

it('keeps newer Oura app samples available before selecting a continuous chain', () => {
  const source = 'com.ouraring.oura';
  const samples = [
    { ...interval(source, '00:00', '01:00', 'awake'), appVersion: '100' },
    { ...interval(source, '01:00', '02:00', 'light'), appVersion: '100' },
    { ...interval(source, '00:15', '01:15', 'deep'), appVersion: '101' },
    { ...interval(source, '01:15', '01:45', 'rem'), appVersion: '101' },
  ];
  expect(normalizeSleep(samples, 'healthkit')[0].stages).toEqual({
    awakeMinutes: 15, lightMinutes: 15, deepMinutes: 60, remMinutes: 30,
  });
});
