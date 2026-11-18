import { SupplementPlan } from '@/app/domain/SupplementPlan';
import { SupplementPlanEntry } from '@/app/domain/SupplementPlanEntry';
import { PlanCategory } from '@/types/planCategory';
import type { TrainingActivityFilter, TrainingIntensityFilter } from '@/types/training';

export type PlanTipEntry = {
  startedAt: string;
  id: string;
  createdBy: string;
  editedAt: string;
  editedBy: string;
  tipId: string;
  planCategory: Exclude<PlanCategory, 'supplement'>;
  comment?: string;
};

export type PlanTipInput = Omit<PlanTipEntry, 'id'>;

export type ArchivedPlanTipEntry = PlanTipEntry & {
  endedAt: string;
};

export type ArchivedSupplementPlanEntry = SupplementPlanEntry & {
  endedAt: string;
};

export type ReasonSummary = {
  text: string;
  createdAt: string;
};

export type PlansByCategory = {
  supplements: SupplementPlan[];
  training: PlanTipEntry[];
  nutrition: PlanTipEntry[];
  other: PlanTipEntry[];
  reasonSummary: ReasonSummary;
};

export type PlanDraftTip = Omit<PlanTipEntry, 'id'> & { id?: string };

export type PlanDraft = Omit<PlansByCategory, 'training' | 'nutrition' | 'other'> & {
  requestedGoals?: string[];
  training: PlanDraftTip[];
  nutrition: PlanDraftTip[];
  other: PlanDraftTip[];
};

export type ArchivedPlansByCategory = {
  training: ArchivedPlanTipEntry[];
  nutrition: ArchivedPlanTipEntry[];
  other: ArchivedPlanTipEntry[];
  supplements: ArchivedSupplementPlanEntry[];
};

export type TrainingPlanSettings = {
  sessionsPerWeek?: number;
  sessionDurationMinutes?: number;
  activityType?: TrainingActivityFilter;
  minimumIntensity?: TrainingIntensityFilter;
};

export const EMPTY_PLANS: PlansByCategory = {
  supplements: [],
  training: [],
  nutrition: [],
  other: [],
  reasonSummary: { text: '', createdAt: '' },
};

export const EMPTY_ARCHIVED_PLANS: ArchivedPlansByCategory = {
  training: [],
  nutrition: [],
  other: [],
  supplements: [],
};
