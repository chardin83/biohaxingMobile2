export function isDashboardProgressPreviewEnabled() {
  return __DEV__ && process.env.EXPO_PUBLIC_DASHBOARD_PROGRESS_PREVIEW === '1';
}
