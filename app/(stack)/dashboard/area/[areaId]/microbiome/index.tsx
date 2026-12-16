import { router, useLocalSearchParams } from 'expo-router';
import { useTheme } from 'expo-router/react-navigation';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { Card } from '@/components/ui/Card';
import Container from '@/components/ui/Container';
import MicrobiomeTipLinks from '@/components/ui/MicrobiomeTipLinks';
import ReferencedText from '@/components/ui/ReferencedText';
import { microbiome } from '@/locales/microbiome';

export default function MicrobiomeDetailsScreen() {
  const { probioticId, areaId } = useLocalSearchParams<{ probioticId: string; areaId?: string }>();
  const { t } = useTranslation();
  const { colors } = useTheme();

  const probiotic = microbiome.find(b => b.id === probioticId);
  if (!probiotic) {
    return (
      <Container
        background="gradient"
        gradientKey="sunriseUp"
        gradientLocations={colors.gradients?.sunriseUp?.locations as any}
        onBackPress={() => router.replace(`/dashboard/area/${areaId}`)}
        showBackButton
      >
        <ThemedText type="title3" style={[styles.error, { color: colors.error }]}>Probiotika saknas</ThemedText>
      </Container>
    );
  }

  // Visa beskrivning för rätt area om areaId finns, annars första area
  const area = areaId
    ? probiotic.areas.find(a => a.id === areaId)
    : probiotic.areas[0];

  const handleTipPress = (tipId: string, tipAreaIds: string[]) => {
    const targetAreaId = areaId && tipAreaIds.includes(areaId) ? areaId : tipAreaIds[0];

    if (!targetAreaId) {
      return;
    }

    router.push({
      pathname: `/dashboard/area/${targetAreaId}/details` as any,
      params: {
        tipId,
      },
    });
  };

  return (
    <Container
      background="gradient"
      gradientKey="sunrise"
      gradientLocations={colors.gradients?.sunrise?.locations3 as any}
      onBackPress={() => router.replace(`/dashboard/area/${areaId}`)}
      showBackButton
    >
      <Card title={t(`microbiome:${probiotic.titleKey}`)}>
        <ThemedText type="default"> {t(`microbiome:${area?.descriptionKey}`)} </ThemedText>
      </Card>
      <ReferencedText
        text={t(`microbiome:${probiotic.descriptionKey}`)}
        references={probiotic.references}
        referencesTitle={t('common:nutritionTargetSection.references')}
        textType="default"
      />
      <MicrobiomeTipLinks microbe={probiotic.id} onPress={tip => handleTipPress(tip.id, tip.areas.map(item => item.id))} />
    </Container>
  );
}

const styles = StyleSheet.create({
  error: {
    fontSize: 18,
    textAlign: 'center',
    marginTop: 40,
  },
});
