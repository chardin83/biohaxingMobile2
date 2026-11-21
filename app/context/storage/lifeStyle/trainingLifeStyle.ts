import type { ClockTime } from '@/types/ClockTime';
import { isExerciseWithinFourHoursBeforeBedtime } from '@/utils/sleepTimeUtils';

import { isImportedTraining } from '../training/trainingImport';
import type { TrainingLogEntry } from '../training/trainingTypes';
import type { LifeStyleDay, LifeStyleEntry } from './lifeStyleTypes';

function getManualIntenseTrainingTimes(entries: readonly TrainingLogEntry[]): string[] {
  return entries.flatMap(entry => {
    if (isImportedTraining(entry) || (entry.intensity !== 'intense' && entry.intensity !== 'high')) return [];
    const end = entry.endTime ? Date.parse(entry.endTime) : Date.parse(entry.startTime ?? '') + entry.durationMinutes * 60_000;
    return Number.isFinite(end) ? [new Date(end).toISOString()] : [];
  }).sort((a, b) => a.localeCompare(b));
}

export function getWearableExerciseAnswer(entry?: LifeStyleEntry) {
  if (entry?.source === 'wearable') return { value: entry.value, recordedAt: entry.recordedAt };
  return entry?.wearableAnswer;
}

export function mergeExerciseAnswers(
  wearableAnswer?: { value: boolean; recordedAt: string },
  trainingAnswer?: { value: boolean; recordedAt: string },
  trainingTimes?: string[],
): LifeStyleEntry | undefined {
  if (!trainingAnswer) return wearableAnswer && { ...wearableAnswer, source: 'wearable' };
  const answer = wearableAnswer?.value && !trainingAnswer.value ? wearableAnswer : trainingAnswer;
  return { ...answer, source: 'training', trainingAnswer, trainingTimes, wearableAnswer };
}

function getExerciseAnswer(times: readonly string[], bedtime: ClockTime) {
  const matchingTime = times.findLast(time => isExerciseWithinFourHoursBeforeBedtime(time, bedtime));
  const recordedAt = matchingTime ?? times.at(-1);
  return recordedAt ? { value: matchingTime !== undefined, recordedAt } : undefined;
}

export function updateExerciseBeforeSleepForDay(
  day: LifeStyleDay | undefined,
  training: readonly TrainingLogEntry[],
  bedtime: ClockTime,
  isToday: boolean,
): LifeStyleDay | undefined {
  const entry = day?.intenseExerciseBeforeSleep;
  if (entry && entry.source !== 'wearable' && entry.source !== 'training') return day;

  const times = getManualIntenseTrainingTimes(training);
  const trainingChanged = times.join(',') !== (entry?.trainingTimes ?? []).join(',');
  if (!isToday && !trainingChanged) return day;

  const storedWearable = getWearableExerciseAnswer(entry);
  const wearable = isToday && storedWearable ? getExerciseAnswer([storedWearable.recordedAt], bedtime) : storedWearable;
  const trainingAnswer = getExerciseAnswer(times, bedtime);
  const updated = mergeExerciseAnswers(wearable, trainingAnswer, trainingAnswer ? times : undefined);
  if (JSON.stringify(entry) === JSON.stringify(updated)) return day;
  if (updated) return { ...day, intenseExerciseBeforeSleep: updated };

  const remaining = { ...day };
  delete remaining.intenseExerciseBeforeSleep;
  return Object.keys(remaining).length ? remaining : undefined;
}
