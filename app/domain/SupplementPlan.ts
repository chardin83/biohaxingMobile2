import { SupplementPlanEntry } from './SupplementPlanEntry';

export interface SupplementPlan {
  id: string;
  name: string;
  prefferedTime: string;
  supplements: SupplementPlanEntry[];
  notify: boolean;
  notificationId?: string;
  reason?: string;
}

export type SupplementPlanInput = Omit<SupplementPlan, 'id'>;
