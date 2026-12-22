import { useTheme } from 'expo-router/react-navigation';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import type { MicrobiomeArea, MicrobiomeBacteria } from '@/locales/microbiome';

import { IconSymbol } from './IconSymbol';
import { PressableCard } from './PressableCard';

type MicrobiomeCardProps = Readonly<{
  bacteria: MicrobiomeBacteria;
  area: MicrobiomeArea;
  onPress: () => void;
}>;

export default function MicrobiomeCard({ bacteria, area, onPress }: MicrobiomeCardProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const title = t(`microbiome:${bacteria.titleKey}`);

  return (
    <PressableCard onPress={onPress}>
      <View style={styles.heading}>
        <ThemedText type="title3" selectable={false} style={styles.title}>{title}</ThemedText>
        <IconSymbol name="chevron.right" size={22} color={colors.primary} />
      </View>
      <ThemedText type="default" selectable={false}>{t(`microbiome:${area.descriptionKey}`)}</ThemedText>
    </PressableCard>
  );
}

const styles = StyleSheet.create({
  heading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flex: 1 },
});
