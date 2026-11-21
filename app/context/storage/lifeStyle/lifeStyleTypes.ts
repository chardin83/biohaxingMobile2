import type { LifeStyleId } from '@/constants/lifeStyle';

type ExerciseAnswer = { value: boolean; recordedAt: string };
export type LifeStyleEntry = ExerciseAnswer & {
  source?: 'journal' | 'wearable' | 'training';
  trainingTimes?: string[];
  trainingAnswer?: ExerciseAnswer;
  wearableAnswer?: ExerciseAnswer;
};
export type SyncedExerciseBeforeSleep = { date: string; value: boolean; recordedAt: string };
export type LifeStyleDay = Partial<Record<LifeStyleId, LifeStyleEntry>>;
export type LifeStyleLog = Record<string, LifeStyleDay>;
