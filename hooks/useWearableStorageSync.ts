import { useCallback } from 'react';

import { useStorage } from '@/src/context/StorageContext';
import { syncWearableMetricsToStorage } from '@/wearables/syncMetricsToStorage';
import { useWearable } from '@/wearables/wearableProvider';

export const useWearableStorageSync = () => {
  const { adapter, isSyncing, beginSync, finishSync, markSynced } = useWearable();

  const { healthSyncEnabled, upsertMetricEntries, upsertTrainingEntries, syncExerciseBeforeSleep, isReadyForHealthSync } = useStorage();

  const sync = useCallback(async () => {
    if (!isReadyForHealthSync || !beginSync()) return;

    let syncError: string | undefined;
    try {
      if (adapter.source === 'none') return;
      if (adapter.source === 'healthconnect') {
        if (!healthSyncEnabled) return 'healthConnectDisabled' as const;
        const status = await adapter.getStatus();
        if (status.state === 'error') throw new Error(status.message);
        if (status.state !== 'connected') throw new Error('Health Connect read permissions are missing');
      }
      await syncWearableMetricsToStorage(adapter, upsertMetricEntries, 30, upsertTrainingEntries, syncExerciseBeforeSleep);

      markSynced();
    } catch (error) {
      syncError = error instanceof Error ? error.message : String(error);
      throw error;
    } finally {
      finishSync(syncError);
    }
  }, [adapter, healthSyncEnabled, isReadyForHealthSync, beginSync, finishSync, markSynced, upsertMetricEntries, upsertTrainingEntries, syncExerciseBeforeSleep]);

  return {
    sync,
    isSyncing,
  };
};
