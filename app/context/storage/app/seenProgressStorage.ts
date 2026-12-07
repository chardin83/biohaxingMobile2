import AsyncStorage from '@react-native-async-storage/async-storage';

const storageKeys = {
  habits: 'seenAutomaticHabitGoals',
  training: 'seenImportedTrainingGoals',
} as const;

export type ProgressCategory = keyof typeof storageKeys;
export type SeenProgress = Record<ProgressCategory, ReadonlySet<string>>;

export async function saveSeenProgress(category: ProgressCategory, keys: ReadonlySet<string>): Promise<void> {
  await AsyncStorage.setItem(storageKeys[category], JSON.stringify([...keys]));
}

async function loadCategory(category: ProgressCategory, initialKeys: ReadonlySet<string>): Promise<ReadonlySet<string>> {
  const saved = await AsyncStorage.getItem(storageKeys[category]);
  if (saved !== null) return new Set<string>(JSON.parse(saved));

  await saveSeenProgress(category, initialKeys);
  return initialKeys;
}

export async function loadSeenProgress(initial: SeenProgress): Promise<SeenProgress> {
  const [habits, training] = await Promise.all([loadCategory('habits', initial.habits), loadCategory('training', initial.training)]);
  return { habits, training };
}
