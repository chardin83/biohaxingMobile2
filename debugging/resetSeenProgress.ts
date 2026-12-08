import AsyncStorage from '@react-native-async-storage/async-storage';

import { saveSeenProgress } from '@/src/context/storage/app/seenProgressStorage';

const lastResetKey = 'development:lastSeenProgressReset';

// In .env.local, use "always" for every launch or a new token for one launch.
export async function resetSeenProgress(token = process.env.EXPO_PUBLIC_SEEN_PROGRESS_RESET): Promise<void> {
  if (!__DEV__ || !token) return;
  const resetEveryLaunch = token === 'always';
  if (!resetEveryLaunch && (await AsyncStorage.getItem(lastResetKey)) === token) return;

  await Promise.all([saveSeenProgress('habits', new Set()), saveSeenProgress('training', new Set())]);
  if (!resetEveryLaunch) await AsyncStorage.setItem(lastResetKey, token);
}
