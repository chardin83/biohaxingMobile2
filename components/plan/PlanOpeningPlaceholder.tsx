import { LinearGradient } from 'expo-linear-gradient';
import { useBottomTabBarHeight } from 'expo-router/js-tabs';
import { useTheme } from 'expo-router/react-navigation';
import { useTranslation } from 'react-i18next';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import AIChatBox from '@/components/ui/AIChatBox';
import AIShortcut from '@/components/ui/AIShortcut';
import AppButton from '@/components/ui/AppButton';
import { Card } from '@/components/ui/Card';
import { IconSymbol } from '@/components/ui/IconSymbol';
import { supportsAndroidBackdropBlur } from '@/components/ui/tabbarUtils';

import { CreatePlanCard } from './CreatePlanCard';
import PlanCategoryIcon from './PlanCategoryIcon';

const planSections = [
  { category: 'training', title: 'plan.trainingHeader' },
  { category: 'nutrition', title: 'plan.nutritionHeader' },
  { category: 'supplement', title: 'plan.supplementSectionTitle' },
  { category: 'other', title: 'plan.otherHeader' },
] as const;

export function PlanOpeningPlaceholder() {
  const { colors } = useTheme();
  const { t } = useTranslation('common');
  const tabBarHeight = useBottomTabBarHeight();
  const shortcutBottomInset = Platform.OS === 'ios' || supportsAndroidBackdropBlur ? tabBarHeight : 0;
  const { colors: gradientColors, start, end } = colors.gradients.sunrise;
  const [top, middle, bottom] = gradientColors;
  const fill = { backgroundColor: colors.textWeak };

  return (
    <LinearGradient colors={[top, middle, bottom]} start={start} end={end} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <CreatePlanCard />
        <View style={styles.sections}>
          {planSections.map(({ category, title }) => (
            <View key={category} style={styles.section}>
              <PlanCategoryIcon category={category} />
              <ThemedText type="title3" style={styles.sectionTitle} accessibilityRole="header">
                {t(title)}
              </ThemedText>
              <View style={[styles.marker, fill]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />
              <IconSymbol name="chevron.right" size={32} color={colors.icon} style={styles.chevron} />
            </View>
          ))}
        </View>
        <View style={styles.archivedPlansButtonWrapper}>
          <AppButton title={t('plan.previousPlans')} icon="archive" variant="secondary" disabled onPress={() => undefined} />
        </View>
        <Card style={styles.questionsCard}>
          <AIChatBox
            description={t('createPlan.questions.description')}
            questions={[t('createPlan.questions.benefits'), t('createPlan.questions.focus'), t('createPlan.questions.review')]}
            disabled
            onQuestionPress={() => undefined}
          />
        </Card>
      </ScrollView>
      <AIShortcut label={t('aiChatBox.title')} bottomInset={shortcutBottomInset} disabled onPress={() => undefined} />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingHorizontal: 18, paddingTop: 40, paddingBottom: 200 },
  sections: { paddingTop: 20, paddingBottom: 42, paddingHorizontal: 20, gap: 18 },
  section: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 32 },
  sectionTitle: { flex: 1 },
  marker: { width: 28, height: 28, borderRadius: 14, marginRight: 6 },
  chevron: { transform: [{ rotate: '90deg' }] },
  archivedPlansButtonWrapper: { marginHorizontal: 20, marginBottom: 24 },
  questionsCard: { marginTop: 12 },
});
