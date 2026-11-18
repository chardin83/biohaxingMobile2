import { isDeletedSyncedMetric, type MetricDeletionRange } from '@/app/context/storage/metrics/deletedMetricStorage';
import { getAllMetricEntries } from '@/app/context/storage/metrics/metricStorage';
import { MetricEntry } from '@/app/context/storage/metrics/metricTypes';
import { loadDeletedTrainingKeys, workoutToTrainingEntry } from '@/app/context/storage/training/trainingImport';
import type { TrainingLogEntry } from '@/app/context/storage/training/trainingTypes';
import { getUserProfile } from '@/app/context/storage/userProfile/userProfileStore';
import { ClockTime } from '@/types/ClockTime';
import { toDateKey } from '@/utils/dateUtils';

import { prioritizeSyncedMetrics } from './metricSourcePriority';
import { reconcileSyncedMetrics } from './reconcileSyncedMetrics';
import { buildSyncedRecoveryMetrics } from './recoveryMetrics';
import { copyProvenance } from './sampleProvenance';
import { BloodPressureReading, WearableAdapter } from './types';

export const WEARABLE_SYNC_INTERVAL_MS = 5 * 60 * 1000;

type UpsertMetricEntries = (entries: MetricEntry[], deletionRange?: MetricDeletionRange) => void;

function hasDeep(entry: any): entry is typeof entry & {
  stages: {
    deepMinutes: number;
  };
} {
  return typeof entry?.stages?.deepMinutes === 'number';
}

function hasRem(entry: any): entry is typeof entry & {
  stages: {
    remMinutes: number;
  };
} {
  return typeof entry?.stages?.remMinutes === 'number';
}

function hasBedtime(entry: any): entry is typeof entry & {
  bedtimeMinutes: number;
} {
  return typeof entry?.bedtimeMinutes === 'number';
}

function isValidBloodPressureReading(reading: BloodPressureReading) {
  return (
    typeof reading.systolic === 'number' &&
    Number.isFinite(reading.systolic) &&
    typeof reading.diastolic === 'number' &&
    Number.isFinite(reading.diastolic) &&
    typeof reading.recordedAt === 'string' &&
    !Number.isNaN(new Date(reading.recordedAt).getTime())
  );
}

function toRecordedAt(date: string) {
  return `${date}T00:00:00.000Z`;
}

function toBedtimeMinutes(startTime?: string) {
  if (!startTime) {
    return null;
  }

  const parsed = new Date(startTime);
  const timestamp = parsed.getTime();

  if (Number.isNaN(timestamp)) {
    return null;
  }

  return parsed.getHours() * 60 + parsed.getMinutes();
}

export function shouldSyncWearableData(lastSyncAt?: string, intervalMs = WEARABLE_SYNC_INTERVAL_MS) {
  if (!lastSyncAt) {
    return true;
  }

  const lastSync = new Date(lastSyncAt).getTime();

  if (Number.isNaN(lastSync)) {
    return true;
  }

  return Date.now() - lastSync >= intervalMs;
}

function getMinutesBeforeBedtime(lastIntenseExerciseAt: string, bedtime: ClockTime): number | null {
  const intenseAt = new Date(lastIntenseExerciseAt);
  if (Number.isNaN(intenseAt.getTime())) {
    return null;
  }
  const [hours, minutes] = bedtime.split(':').map(Number);
  const bedtimeAt = new Date(intenseAt.getFullYear(), intenseAt.getMonth(), intenseAt.getDate(), hours, minutes, 0, 0);
  return Math.round((bedtimeAt.getTime() - intenseAt.getTime()) / 60000);
}

export async function syncWearableMetricsToStorage(adapter: WearableAdapter, upsertMetricEntries: UpsertMetricEntries, lookbackDays = 30, upsertTrainingEntries?: (entries: TrainingLogEntry[]) => void) {
  const end = new Date();
  const start = new Date(end.getTime() - lookbackDays * 24 * 60 * 60 * 1000);
  // Rounding to midnight can cross Health Connect's history limit after first authorization.
  if (adapter.source !== 'healthconnect') start.setHours(0, 0, 0, 0);
  const range = {
    start: start.toISOString(),
    end: end.toISOString(),
  };
  // Daily summaries use a local calendar date, while timestamped samples can use UTC.
  const deletionRange = {
    startDay: [toDateKey(start), range.start.slice(0, 10)].sort()[0],
    endDay: [toDateKey(end), range.end.slice(0, 10)].sort()[1],
  };

  const readErrors: string[] = [];
  const allowPartialRead = <T,>(read: Promise<T[]>, label: string) =>
    read.catch((error: unknown) => {
      const message = error instanceof Error ? error.message : String(error);
      readErrors.push(`${label} · ${message}`);
      console.warn(`[WearableSync] Failed to fetch ${label}`, error);
      return [];
    });
  const android = adapter.source === 'healthconnect';
  const sleepRead = adapter.getSleep(range);
  const vo2MaxRead = adapter.getVO2Max(range);
  const activityRead = adapter.getDailyActivity(range);
  const [sleep, vo2Max, activity, hrvs, restingHeartRates, bloodPressure, userProfile, savedMetrics] = await Promise.all([
    android ? allowPartialRead(sleepRead, 'Sleep') : sleepRead,
    android ? allowPartialRead(vo2MaxRead, 'VO₂ max') : vo2MaxRead,
    android ? allowPartialRead(activityRead, 'Activity') : activityRead,
    allowPartialRead(adapter.getHRV(range), 'HRV'),
    allowPartialRead(adapter.getRestingHeartRate(range), 'Resting heart rate'),
    allowPartialRead(adapter.getBloodPressure(range), 'Blood pressure'),
    getUserProfile(),
    getAllMetricEntries(deletionRange),
  ]);


  if (android && readErrors.length > 0 && ![sleep, vo2Max, activity, hrvs, restingHeartRates, bloodPressure].some(records => records.length > 0)) {
    throw new Error(readErrors.join('\n'));
  }

  if (upsertTrainingEntries) {
    await loadDeletedTrainingKeys();
    const workouts = activity.flatMap(day => day.workouts ?? []).map(workoutToTrainingEntry).filter((entry): entry is TrainingLogEntry => entry !== undefined);
    upsertTrainingEntries(workouts);
  }

  const notesLabel = adapter.source === 'healthkit' ? 'AppleHealth' : 'HealthConnect';

  const bloodPressureEntries = bloodPressure.filter(isValidBloodPressureReading).flatMap(reading => {
    const readingNotes = notesLabel;

    return [
      {
        metricId: 'systolic_bp',
        value: reading.systolic,
        unit: 'mmHg',
        recordedAt: reading.recordedAt,
        notes: readingNotes,
        ...copyProvenance(reading),
      } satisfies MetricEntry,

      {
        metricId: 'diastolic_bp',
        value: reading.diastolic,
        unit: 'mmHg',
        recordedAt: reading.recordedAt,
        notes: readingNotes,
        ...copyProvenance(reading),
      } satisfies MetricEntry,
    ];
  });

  const entries: MetricEntry[] = [
    ...sleep
      .filter(entry => typeof entry.durationMinutes === 'number')
      .map(
        entry =>
          ({
            metricId: 'sleep_duration',
            value: entry.durationMinutes,
            unit: 'min',
            recordedAt: toRecordedAt(entry.date),
            notes: notesLabel,
            ...copyProvenance(entry),
          }) satisfies MetricEntry
      ),

    ...sleep.filter(hasDeep).map(
      entry =>
        ({
          metricId: 'deep_sleep',
          value: entry.stages.deepMinutes,
          unit: 'min',
          recordedAt: toRecordedAt(entry.date),
          notes: notesLabel,
          ...copyProvenance(entry),
        }) satisfies MetricEntry
    ),

    ...sleep.filter(hasRem).map(
      entry =>
        ({
          metricId: 'rem_sleep',
          value: entry.stages.remMinutes,
          unit: 'min',
          recordedAt: toRecordedAt(entry.date),
          notes: notesLabel,
          ...copyProvenance(entry),
        }) satisfies MetricEntry
    ),

    ...sleep
      .map(entry => ({
        date: entry.date,
        bedtimeMinutes: toBedtimeMinutes(entry.startTime),
        ...copyProvenance(entry),
      }))
      .filter(hasBedtime)
      .map(
        entry =>
          ({
            metricId: 'sleep_bedtime',
            value: entry.bedtimeMinutes,
            unit: 'min_from_midnight',
            recordedAt: toRecordedAt(entry.date),
            notes: notesLabel,
            ...copyProvenance(entry),
          }) satisfies MetricEntry
      ),

    ...vo2Max.map(
      entry =>
        ({
          metricId: 'vo2_max',
          value: entry.value,
          unit: 'ml/kg/min',
          recordedAt: toRecordedAt(entry.date),
          notes: notesLabel,
          ...copyProvenance(entry),
        }) satisfies MetricEntry
    ),

    ...activity.flatMap(entry =>
      typeof entry.steps === 'number' && Number.isFinite(entry.steps) && entry.steps >= 0
        ? [{
            metricId: 'steps',
            value: entry.steps,
            unit: 'count',
            recordedAt: toRecordedAt(entry.date),
            notes: notesLabel,
          } satisfies MetricEntry]
        : []
    ),

    ...activity
      .filter(entry => typeof entry.lastIntenseExerciseAt === 'string' && Boolean(userProfile.bedtime))
      .map(entry => ({
        entry,
        minutes: getMinutesBeforeBedtime(entry.lastIntenseExerciseAt!, userProfile.bedtime!),
      }))
      .filter(
        (
          item
        ): item is typeof item & {
          minutes: number;
        } => item.minutes !== null
      )
      .map(({ entry, minutes }) => {
        return {
          metricId: 'intense_exercise_before_sleep',
          value: minutes,
          unit: 'min',
          recordedAt: toRecordedAt(entry.date),
          notes: notesLabel,
          ...copyProvenance(entry.lastIntenseProvenance ?? entry),
        } satisfies MetricEntry;
      }),

    ...activity
      .filter(entry => typeof entry.activeMinutes === 'number' && !upsertTrainingEntries)
      .map(
        entry =>
          ({
            metricId: 'active_minutes',
            value: entry.activeMinutes as number,
            unit: 'min',
            recordedAt: toRecordedAt(entry.date),
            notes: notesLabel,
            ...copyProvenance(entry.activeProvenance ?? entry),
          }) satisfies MetricEntry
      ),

    ...activity
      .filter(entry => typeof entry.intensityMinutes === 'number' && !upsertTrainingEntries)
      .map(
        entry =>
          ({
            metricId: 'intensity_minutes',
            value: entry.intensityMinutes as number,
            unit: 'min',
            recordedAt: toRecordedAt(entry.date),
            notes: notesLabel,
            ...copyProvenance(entry.intensityProvenance ?? entry),
          }) satisfies MetricEntry
      ),

    ...hrvs.flatMap(entry =>
      (
        [
          { metricId: 'hrv_rmssd', value: entry.rmssdMs },
          { metricId: 'hrv_sdnn', value: entry.sdnnMs },
        ] as const
      )
        .filter((metric): metric is typeof metric & { value: number } => typeof metric.value === 'number' && Number.isFinite(metric.value))
        .map(
          metric =>
            ({
              metricId: metric.metricId,
              value: metric.value,
              unit: 'ms',
              recordedAt: entry.recordedAt ?? toRecordedAt(entry.date),
              notes: notesLabel,
              ...copyProvenance(entry),
            }) satisfies MetricEntry
        )
    ),

    ...restingHeartRates
      .filter(entry => typeof entry.bpm === 'number')
      .map(
        entry =>
          ({
            metricId: 'resting_hr',
            value: entry.bpm,
            unit: 'bpm',
            recordedAt: toRecordedAt(entry.date),
            notes: notesLabel,
            ...copyProvenance(entry),
          }) satisfies MetricEntry
      ),

    ...bloodPressureEntries,
  ];

  const importedEntries: MetricEntry[] = entries.map(entry => ({ ...entry, origin: adapter.source }));
  const activeEntries = prioritizeSyncedMetrics(importedEntries.filter(entry => !isDeletedSyncedMetric(entry, deletionRange)));
  const recoveryEntries = buildSyncedRecoveryMetrics(
    reconcileSyncedMetrics(
      savedMetrics.filter(entry => !isDeletedSyncedMetric(entry, deletionRange)),
      activeEntries
    ),
    activeEntries
  ).map(entry => ({ ...entry, origin: 'calculated' as const }));
  const syncedEntries = [...activeEntries, ...recoveryEntries];
  upsertMetricEntries(syncedEntries, deletionRange);

  return {
    entryCount: syncedEntries.length,
    bloodPressureReadingCount: bloodPressure.length,
  };
}
