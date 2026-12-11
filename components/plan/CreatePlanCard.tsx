import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { PressableCard } from '@/components/ui/PressableCard';

export function CreatePlanCard() {
  const router = useRouter();
  const { t } = useTranslation('common');

  return (
    <PressableCard style={styles.card} onPress={() => router.push('/plan/create')}>
      <ThemedText type="title3" style={styles.title}>
        ✨ {t('plan.aiCreateTitle')}
      </ThemedText>
      <ThemedText type="default" style={styles.description}>
        {t('plan.aiCreateDescription')}
      </ThemedText>
    </PressableCard>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: 60 },
  title: { textAlign: 'center', paddingHorizontal: 16 },
  description: { textAlign: 'center', opacity: 0.7, marginTop: 4 },
});
