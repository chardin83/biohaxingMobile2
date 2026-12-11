import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from 'expo-router/react-navigation';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import TextInput from '@/components/ui/inputs/TextInput';

export function SearchOpeningPlaceholder() {
  const { colors } = useTheme();
  const { t } = useTranslation('common');
  const fill = { backgroundColor: colors.textWeak };
  const { colors: gradientColors, locations1, start, end } = colors.gradients.sunrise;
  const [top, middle, bottom] = gradientColors;

  return (
    <LinearGradient colors={[top, middle, bottom]} locations={[locations1[0], locations1[1], locations1[2]]} start={start} end={end} style={styles.screen}>
      <TextInput label={t('search.label')} disabled containerStyle={styles.input} />
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <View style={styles.filters}>
          <View style={[styles.line, fill, styles.filter]} />
          <View style={[styles.line, fill, styles.filter]} />
        </View>
        <View style={[styles.line, fill, styles.count]} />
        <Card style={styles.results}>
          <View style={[styles.line, fill, styles.level]} />
          {[0, 1, 2].map(row => (
            <Card key={row} style={styles.tip}>
              <View style={[styles.line, fill, styles.tipTitle]} />
              <View style={[styles.line, fill, styles.tipDescription]} />
            </Card>
          ))}
        </Card>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 18, paddingTop: 50 },
  input: { marginBottom: 20 },
  filters: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, marginBottom: 12 },
  line: { height: 14, borderRadius: 7 },
  filter: { width: '18%' },
  count: { width: '14%', marginBottom: 12 },
  results: { gap: 12 },
  level: { width: '36%', marginBottom: 4 },
  tip: { gap: 10, marginVertical: 0 },
  tipTitle: { width: '52%' },
  tipDescription: { width: '88%' },
});
