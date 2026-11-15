import type { DailyHabitTracking, HabitEntry } from '@/app/context/storage/habits/habitTypes';
import type { MetricEntry } from '@/app/context/storage/metrics/metricTypes';
import type { PlanTipEntry } from '@/app/context/storage/plans/planTypes';
import type { UserProfile } from '@/app/context/storage/userProfile/userProfileTypes';
import { tips } from '@/locales/tips';
import { toDateKey } from '@/utils/dateUtils';

import { getSleepScheduleAssessment } from './sleepScheduleProgress';

export const getActiveHabitTarget = (plans: PlanTipEntry[], key: string, date: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > toDateKey(new Date())) return undefined;
  for (const plan of plans) {
    const started = new Date(plan.startedAt);
    if (Number.isNaN(started.getTime()) || date < toDateKey(started)) continue;
    const tip = tips.find(item => item.id === plan.tipId);
    const target = tip?.habitTargets?.find(item => item.trackingKey === key) ?? (tip?.goalConfirmation?.trackingKey === key
      ? { trackingKey: tip.goalConfirmation.trackingKey, amount: 1, unit: 'count' as const, inputMode: 'daily-check' as const }
      : undefined);
    if (target) return { target, period: tip!.targetPeriod };
  }
  return undefined;
};

export const prepareManualHabitResult = (plans: PlanTipEntry[], key: string, date: string, entry: HabitEntry): HabitEntry | undefined => {
  const active = getActiveHabitTarget(plans, key, date);
  if (!active || active.target.inputMode === 'automatic' || active.target.lifeStyleKeys || !Number.isFinite(entry.value) || entry.value < 0) return undefined;
  const value = entry.value;
  return {
    ...entry,
    value,
    targetAmount: active.target.amount,
    isFulfilled: active.period === 'daily' ? value >= active.target.amount : undefined,
  };
};

const getLatestSleepMetrics = (entries: MetricEntry[]) => {
  const latestByMetric = {
    sleep_bedtime: new Map<string, MetricEntry>(),
    sleep_duration: new Map<string, MetricEntry>(),
  };
  for (const entry of entries) {
    if (entry.metricId !== 'sleep_bedtime' && entry.metricId !== 'sleep_duration') continue;
    if (!Number.isFinite(entry.value) || entry.value < 0) continue;
    if (entry.metricId === 'sleep_bedtime' && entry.value >= 1440) continue;
    const recorded = new Date(entry.recordedAt);
    if (Number.isNaN(recorded.getTime())) continue;
    const date = toDateKey(recorded);
    const latest = latestByMetric[entry.metricId];
    const previous = latest.get(date);
    if (!previous || recorded.getTime() >= new Date(previous.recordedAt).getTime()) latest.set(date, entry);
  }
  return latestByMetric;
};

const buildBedtimeResult = (
  date: string,
  entry: MetricEntry,
  profile: UserProfile,
  existing: HabitEntry | undefined,
  targetAmount: number,
  sourceRevision: string
): HabitEntry | undefined => {
  // Corrections keep the original goal. A settings change alone never changes a saved result.
  const bedtime = existing?.sleepSchedule?.targetBedtime ?? profile.bedtime ?? '23:00';
  const assessment = getSleepScheduleAssessment(date, [entry], { ...profile, bedtime });
  if (assessment.status === 'noData') return undefined;
  const isFulfilled = assessment.status === 'fulfilled';
  return {
    value: isFulfilled ? 1 : 0,
    isFulfilled,
    targetAmount,
    sourceRevision,
    sleepSchedule: assessment,
  };
};

const getSleepHours = (entry: MetricEntry): number => entry.unit === 'hours' ? entry.value : entry.value / 60;

// Run on ingestion, not while rendering progress. Index each night's latest record once.
export const storeAutomaticSleepResults = (
  tracking: DailyHabitTracking,
  entries: MetricEntry[],
  plans: PlanTipEntry[],
  profile: UserProfile
): DailyHabitTracking => {
  const tracksBedtime = plans.some(plan => plan.tipId === 'sleep_timing_circadian');
  const tracksDuration = plans.some(plan => plan.tipId === 'sleep_duration_consistency');
  if (!tracksBedtime && !tracksDuration) return tracking;

  const latestByMetric = getLatestSleepMetrics(entries);

  let updated = tracking;
  const store = (date: string, key: string, result: HabitEntry) => {
    if (updated === tracking) updated = { ...tracking };
    updated[date] = { ...updated[date], [key]: result };
  };

  const bedtimeKey = 'sleep_schedule_consistency';
  for (const [date, entry] of latestByMetric.sleep_bedtime) {
    const active = getActiveHabitTarget(plans, bedtimeKey, date);
    if (!active) continue;
    const existing = tracking[date]?.[bedtimeKey];
    const sourceRevision = `${entry.recordedAt}|${entry.value}|${entry.unit}`;
    if (existing?.sourceRevision === sourceRevision && existing.sleepSchedule) continue;
    const result = buildBedtimeResult(date, entry, profile, existing, active.target.amount, sourceRevision);
    if (result) store(date, bedtimeKey, result);
  }

  const durationKey = 'sleep_duration';
  for (const [date, entry] of latestByMetric.sleep_duration) {
    const active = getActiveHabitTarget(plans, durationKey, date);
    if (!active) continue;
    const sourceRevision = `${entry.recordedAt}|${entry.value}|${entry.unit}`;
    if (tracking[date]?.[durationKey]?.sourceRevision === sourceRevision) continue;
    const value = getSleepHours(entry);
    store(date, durationKey, {
      value,
      isFulfilled: value >= active.target.amount,
      targetAmount: active.target.amount,
      sourceRevision,
    });
  }

  return updated;
};

export const withHRVGoalResults = (
  tracking: DailyHabitTracking,
  entries: MetricEntry[],
  plans: PlanTipEntry[]
): DailyHabitTracking => {
  const hrvPlans = plans.filter(plan => plan.tipId === 'hrv_recovery_monitoring');
  if (!hrvPlans.length) return tracking;

  let updated = tracking;
  const dates = new Set<string>();
  for (const entry of entries) {
    if (entry.metricId !== 'hrv_rmssd' && entry.metricId !== 'hrv_sdnn') continue;
    if (!Number.isFinite(entry.value) || entry.value <= 0) continue;
    const recordedAt = new Date(entry.recordedAt);
    if (!Number.isFinite(recordedAt.getTime())) continue;
    const date = toDateKey(recordedAt);
    if (dates.has(date) || !getActiveHabitTarget(hrvPlans, 'hrv_recorded', date)) continue;
    dates.add(date);
    if (updated === tracking) updated = { ...tracking };
    updated[date] = {
      ...updated[date],
      hrv_recorded: { value: 1, isFulfilled: true, targetAmount: 1 },
    };
  }
  return updated;
};
