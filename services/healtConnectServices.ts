import {
  getSdkStatus,
  initialize,
  requestPermission,
  SdkAvailabilityStatus,
} from 'react-native-health-connect';

import { HEALTH_CONNECT_READ_PERMISSIONS } from '@/wearables/healthConnectAdapter';

export async function requestHealthConnectPermissions(): Promise<boolean> {
  const status = await getSdkStatus();

  if (status !== SdkAvailabilityStatus.SDK_AVAILABLE) {
    return false;
  }

  const initialized = await initialize();

  if (!initialized) {
    return false;
  }

  const grantedPermissions = await requestPermission(HEALTH_CONNECT_READ_PERMISSIONS);

  return grantedPermissions.length > 0;
}
