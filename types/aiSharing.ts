export const PROFILE_SHARING_FIELDS = ['age', 'activityPal'] as const;
export type ProfileSharingField = (typeof PROFILE_SHARING_FIELDS)[number];
export type ProfileSharing = Record<ProfileSharingField, boolean>;
export const DEFAULT_PROFILE_SHARING: ProfileSharing = {
  age: false,
  activityPal: false,
};

export type MetricSharing = { metrics: boolean; lifeStyleLog: boolean; supplements: boolean };
export const DEFAULT_METRIC_SHARING: MetricSharing = { metrics: false, lifeStyleLog: false, supplements: false };
