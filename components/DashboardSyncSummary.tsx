import { useTheme } from 'expo-router/react-navigation';
import { useRouter } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Platform, Pressable, StyleSheet, View } from 'react-native';

import { EMPTY_PLANS } from '@/src/context/storage/plans/planTypes';
import { useStorage } from '@/src/context/StorageContext';
import { ThemedText } from '@/components/ThemedText';
import { CloseButton } from '@/components/ui/CloseButton';
import { CountdownCircle } from '@/components/ui/CountdownCircle';
import type { IconSymbolName } from '@/components/ui/icon-symbol-map';
import { IconSymbol } from '@/components/ui/IconSymbol';
import { ONBOARDING_FINISH_STEPS } from '@/constants/onboarding';
import { isDashboardProgressPreviewEnabled } from '@/debugging/dashboardProgressPreview';
import { getPlannedGoalCategories, type GoalCategory } from '@/services/targetProgress/plannedGoalCategories';
import { toDateKey } from '@/utils/dateUtils';
import { getPendingNutritionSetupTipId } from '@/utils/pendingNutritionSetup';
import { useWearable } from '@/wearables/wearableProvider';

const previewProgress: ReturnType<typeof useStorage>['automaticHabitSummary'] = { isReady: true, newGoalsCount: 4, newTrainingGoalsCount: 2, newGoalsXP: 50 };

function useDashboardSummary() {
  const { t } = useTranslation('common');
  const { colors } = useTheme();
  const storage = useStorage();
  const { plans, onboardingStep, setOnboardingStep, hideHealthSyncPrompt, dailyNutritionTracking, userProfile } = storage;
  const wearable = useWearable();
  const showProgressPreview = isDashboardProgressPreviewEnabled();
  const automaticHabitSummary = showProgressPreview ? previewProgress : storage.automaticHabitSummary;
  const syncError = showProgressPreview ? null : wearable.syncError;
  const [dismissed, setDismissed] = React.useState(false);
  const [welcomeStep, setWelcomeStep] = React.useState<number | null>(null);
  const pendingWelcome = onboardingStep === ONBOARDING_FINISH_STEPS.withAI || onboardingStep === ONBOARDING_FINISH_STEPS.withoutAI;
  React.useEffect(() => {
    if (pendingWelcome && welcomeStep === null) {
      setWelcomeStep(onboardingStep);
      setOnboardingStep(ONBOARDING_FINISH_STEPS.welcomeDismissed);
    }
  }, [pendingWelcome, welcomeStep, onboardingStep, setOnboardingStep]);
  const hasOnboardingWelcome = welcomeStep !== null || pendingWelcome;
  const hasAIPlan = (welcomeStep ?? onboardingStep) === ONBOARDING_FINISH_STEPS.withAI;
  const showOnboardingWelcome = hasOnboardingWelcome;
  const dismiss = () => {
    setDismissed(true);
    if (hasOnboardingWelcome) setOnboardingStep(ONBOARDING_FINISH_STEPS.welcomeDismissed);
  };
  const showFirstMeal = !Object.values(dailyNutritionTracking ?? {}).some(day => day.entries.some(entry => entry.type !== 'drink'));
  const isPending = !automaticHabitSummary?.isReady;
  const plannedCategories = React.useMemo(() => getPlannedGoalCategories(plans ?? EMPTY_PLANS), [plans]);
  const hasProgress = !isPending && !syncError && (automaticHabitSummary?.newGoalsCount ?? 0) > 0;
  const isWelcome = !isPending && !syncError && !hasProgress && plannedCategories.size === 0;
  const isUpToDate = !isPending && !syncError && !isWelcome && (automaticHabitSummary?.newGoalsCount ?? 0) === 0;
  const pendingSetupTipId = React.useMemo(() => getPendingNutritionSetupTipId((plans ?? EMPTY_PLANS).nutrition, userProfile), [plans, userProfile]);
  React.useEffect(() => {
    if (pendingSetupTipId) setDismissed(false);
  }, [pendingSetupTipId]);
  const suggestions = getSummaryActions(showFirstMeal, hideHealthSyncPrompt, plannedCategories, pendingSetupTipId);
  const actions = hasProgress ? suggestions.filter(action => action === 'setup') : suggestions;
  const { accent, text: foreground, iconBackground, progressBackground: cardBackground, progressBorder: cardBorder } = colors.dashboardSync;
  const { titleKey, descriptionKey, headingIcon } = getSummaryHeading(isPending, !!syncError, isWelcome, isUpToDate);
  const title = t(titleKey);
  return {
    t,
    actions,
    pendingSetupTipId,
    dismissed,
    dismiss,
    setDismissed,
    showOnboardingWelcome,
    hasAIPlan,
    showFirstMeal,
    setOnboardingStep,
    hideHealthSyncPrompt,
    isPending,
    hasProgress,
    isWelcome,
    isUpToDate,
    automaticHabitSummary,
    syncError,
    title,
    descriptionKey,
    headingIcon,
    accent,
    foreground,
    cardBackground,
    cardBorder,
    iconBackground,
  };
}

type SummaryActionKey = 'setup' | 'meal' | 'health' | GoalCategory | 'manual';

function getSummaryActions(
  showFirstMeal: boolean,
  hideHealthSyncPrompt: boolean,
  plannedCategories: ReadonlySet<GoalCategory>,
  pendingSetupTipId?: string
): SummaryActionKey[] {
  const actions: SummaryActionKey[] = [];
  if (pendingSetupTipId) actions.push('setup');
  if (showFirstMeal) actions.push('meal');
  if (!hideHealthSyncPrompt) actions.push('health');
  for (const category of ['nutrition', 'other', 'training'] as const) {
    if (!plannedCategories.has(category)) actions.push(category);
  }
  if (actions.length === 0) actions.push('manual');
  return actions.slice(0, 2);
}

type SummaryState = ReturnType<typeof useDashboardSummary>;

export function DashboardSyncSummary() {
  const state = useDashboardSummary();
  if (state.dismissed) return null;
  if (state.showOnboardingWelcome && !state.hasProgress) return <OnboardingSummary state={state} />;
  return <SyncSummary state={state} />;
}

function OnboardingSummary({ state }: Readonly<{ state: SummaryState }>) {
  const { t, hasAIPlan, cardBackground, cardBorder, iconBackground, accent, foreground, dismiss } = state;
  return (
    <View style={[styles.container, { backgroundColor: cardBackground, borderColor: cardBorder }]} testID="dashboard-sync-summary">
      <View style={styles.heading}>
        <View style={[styles.iconCircle, { backgroundColor: iconBackground }]}>
          <IconSymbol name="lotus" size={30} color={accent} />
        </View>
        <View style={styles.headingText}>
          <ThemedText style={[styles.title, { color: foreground }]}>{t('dashboard.sync.welcomeTitle')}</ThemedText>
          <ThemedText style={[styles.description, { color: foreground }]}>
            {t(hasAIPlan ? 'dashboard.sync.aiPlanReady' : 'dashboard.sync.welcomeDescription')}
          </ThemedText>
        </View>
        <CloseButton onPress={dismiss} color={accent} style={styles.closeButton} />
      </View>
      <SummaryCountdown state={state} />
      <SummaryActions actions={state.actions} pendingSetupTipId={state.pendingSetupTipId} />
    </View>
  );
}

function SyncSummary({ state }: Readonly<{ state: SummaryState }>) {
  const { cardBackground, cardBorder, iconBackground, accent, dismiss, isPending, headingIcon } = state;
  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: cardBackground,
          borderColor: cardBorder,
        },
      ]}
      testID="dashboard-sync-summary"
      accessibilityLiveRegion="polite"
    >
      <View style={styles.heading}>
        <View style={[styles.iconCircle, { backgroundColor: iconBackground }]}>
          {isPending ? <ActivityIndicator color={accent} testID="dashboard-sync-spinner" /> : <IconSymbol name={headingIcon} size={30} color={accent} />}
        </View>
        <View style={styles.headingText}>
          <SummaryInformation state={state} />
        </View>
        <CloseButton onPress={dismiss} color={accent} style={styles.closeButton} />
      </View>

      {state.hasProgress && (
        <>
          <SummaryProgressCounts state={state} />
          <SummaryEarnedXP state={state} />
        </>
      )}
      <SummaryCountdown state={state} />
      <SummaryActions actions={state.actions} pendingSetupTipId={state.pendingSetupTipId} />
    </View>
  );
}

function journalProgressDestination(openTab: 'other' | 'training', { automaticHabitSummary }: SummaryState) {
  const today = toDateKey(new Date());
  const unreadDays = openTab === 'training' ? automaticHabitSummary?.newTrainingGoalsByDay : automaticHabitSummary?.newHabitGoalsByDay;
  const latestDate = unreadDays?.find(day => day.date <= today)?.date;
  return {
    pathname: '/(tabs)/journal',
    params: { openTab, selectedDate: latestDate ?? today, progressRequestId: String(Date.now()) },
  } as const;
}

function SummaryInformation({ state }: Readonly<{ state: SummaryState }>) {
  const { t, title, descriptionKey, foreground, hasProgress, automaticHabitSummary } = state;
  const router = useRouter();
  const newGoals = automaticHabitSummary?.newGoalsCount ?? 0;
  const trainingOnly = newGoals > 0 && automaticHabitSummary?.newTrainingGoalsCount === newGoals;
  const description = t(descriptionKey);
  const content = (
    <>
      <ThemedText selectable={!hasProgress} style={[styles.title, { color: foreground }]}>
        {title}
      </ThemedText>
      <ThemedText selectable={!hasProgress} style={[styles.description, { color: foreground }]}>
        {description}
      </ThemedText>
    </>
  );
  if (!hasProgress) return content;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${description}`}
      accessibilityHint={t('dashboard.sync.openProgressHint')}
      onPress={() => router.push(journalProgressDestination(trainingOnly ? 'training' : 'other', state))}
      style={styles.progressInformation}
    >
      {content}
    </Pressable>
  );
}

function SummaryProgressCounts({ state }: Readonly<{ state: SummaryState }>) {
  const { t, automaticHabitSummary } = state;
  const { colors } = useTheme();
  const router = useRouter();
  const palette = colors.dashboardSync;
  const trainingCount = automaticHabitSummary?.newTrainingGoalsCount ?? 0;
  const habitCount = (automaticHabitSummary?.newGoalsCount ?? 0) - trainingCount;
  const categories = [
    { count: habitCount, label: t('dashboard.sync.habitGoalsLabel'), icon: categoryIcons.other, tab: 'other' },
    { count: trainingCount, label: t('dashboard.sync.trainingGoalsLabel'), icon: categoryIcons.training, tab: 'training' },
  ] as const;

  return (
    <View style={[styles.stats, { backgroundColor: palette.progressRowBackground }]}>
      {categories.map(({ count, label, icon, tab }) => (
        <Pressable
          key={tab}
          accessibilityRole="button"
          accessibilityLabel={`${label}. ${t('dashboard.sync.newHabitGoals', { count })}`}
          disabled={count === 0}
          onPress={() => router.push(journalProgressDestination(tab, state))}
          style={styles.stat}
        >
          <View style={[styles.iconCircle, { backgroundColor: palette.iconBackground }]}>
            <IconSymbol name={icon} size={29} color={palette.accent} />
          </View>
          <View style={styles.manualText}>
            <ThemedText style={[styles.statCount, { color: palette.highlight }]}>{count}</ThemedText>
            <ThemedText style={[styles.statLabel, { color: palette.text }]}>{label}</ThemedText>
          </View>
        </Pressable>
      ))}
    </View>
  );
}

function SummaryEarnedXP({ state }: Readonly<{ state: SummaryState }>) {
  const { colors } = useTheme();
  const amount = new Intl.NumberFormat().format(state.automaticHabitSummary?.newGoalsXP ?? 0);
  return (
    <>
      <View style={[styles.divider, { backgroundColor: colors.dashboardSync.innerBorder }]} />
      <View style={styles.xpRow}>
        <IconSymbol name="earnedXP" size={24} color={colors.xpText} />
        <ThemedText type="defaultSemiBold" style={[styles.xpLabel, { color: state.foreground }]}>
          {state.t('dashboard.sync.earnedXP')}
        </ThemedText>
        <View style={[styles.xpBadge, { backgroundColor: colors.xp }]}>
          <ThemedText type="defaultSemiBold" style={{ color: colors.dashboardSync.xpBadgeText }}>
            {state.t('dashboard.sync.earnedXPAmount', { amount })}
          </ThemedText>
        </View>
      </View>
    </>
  );
}

function SummaryActions({ actions, pendingSetupTipId }: Readonly<{ actions: SummaryActionKey[]; pendingSetupTipId?: string }>) {
  return (
    <>
      {actions.map(action => (
        <DashboardAction key={action} action={action} pendingSetupTipId={pendingSetupTipId} />
      ))}
    </>
  );
}

function DashboardAction({ action, pendingSetupTipId }: Readonly<{ action: SummaryActionKey; pendingSetupTipId?: string }>) {
  const { t } = useTranslation('common');
  const router = useRouter();
  if (action === 'setup') {
    if (!pendingSetupTipId) return null;
    return (
      <SummaryAction
        icon="settings"
        title={t('dashboard.sync.completeSetupTitle')}
        description={t('dashboard.sync.completeSetupDescription')}
        onPress={() =>
          router.push({
            pathname: '/(tabs)/journal',
            params: {
              selectedDate: toDateKey(new Date()),
              openTab: 'meal',
              focusTipId: pendingSetupTipId,
              focusRequestId: String(Date.now()),
            },
          })
        }
      />
    );
  }
  if (action === 'meal')
    return (
      <SummaryAction
        icon="meal"
        title={t('dashboard.sync.firstMealTitle')}
        onPress={() => router.push({ pathname: '/(tabs)/journal', params: { openTab: 'meal', selectedDate: toDateKey(new Date()) } })}
      />
    );
  if (action === 'health')
    return (
      <SummaryAction
        icon={Platform.OS === 'android' ? 'smartphone' : 'applelogo'}
        title={t(`dashboard.sync.connectHealth.${Platform.OS === 'android' ? 'android' : 'apple'}`)}
        description={t('dashboard.sync.connectHealth.description')}
        onPress={() => router.push('/(stack)/settings/health-sync')}
      />
    );
  if (action === 'manual')
    return (
      <SummaryAction
        icon="calendar"
        title={t('dashboard.sync.manualTitle')}
        description={t('dashboard.sync.manualDescription')}
        onPress={() => router.push('/(tabs)/journal')}
      />
    );
  return (
    <SummaryAction
      icon={categoryIcons[action]}
      title={t(`dashboard.sync.addGoal.${action}`)}
      onPress={() => router.push({ pathname: '/(tabs)/search', params: { planCategories: action, targetPeriods: 'daily,weekly', goalIntro: action } })}
    />
  );
}

function SummaryCountdown({ state }: Readonly<{ state: SummaryState }>) {
  if (state.isPending || state.syncError || state.hasProgress || state.actions[0] !== 'manual') return null;
  return (
    <View style={styles.countdown}>
      <CountdownCircle onComplete={() => state.setDismissed(true)} accessibilityLabel={state.t('dashboard.sync.closingCountdown')} />
    </View>
  );
}

function getSummaryHeading(isPending: boolean, hasError: boolean, isWelcome: boolean, isUpToDate: boolean) {
  let titleKey = 'dashboard.sync.progressTitle';
  if (isPending) titleKey = 'dashboard.sync.loadingTitle';
  else if (hasError) titleKey = 'dashboard.sync.errorTitle';
  else if (isWelcome) titleKey = 'dashboard.sync.getStartedTitle';
  else if (isUpToDate) titleKey = 'dashboard.sync.upToDateTitle';
  let descriptionKey = 'dashboard.sync.progressDescription';
  if (isPending) descriptionKey = 'dashboard.sync.loadingDescription';
  else if (hasError) descriptionKey = 'dashboard.sync.errorDescription';
  else if (isWelcome) descriptionKey = 'dashboard.sync.welcomeDescription';
  else if (isUpToDate) descriptionKey = 'dashboard.sync.upToDateDescription';
  let headingIcon: IconSymbolName = 'firework';
  if (isUpToDate) headingIcon = 'checkCircle';
  else if (isWelcome) headingIcon = 'lotus';
  return { titleKey, descriptionKey, headingIcon };
}

const categoryIcons = { training: 'trainingRunning', nutrition: 'carbs', other: 'lotus' } as const;

function SummaryAction({
  icon,
  title,
  description,
  onPress,
}: Readonly<{
  icon: IconSymbolName;
  title: string;
  description?: string;
  onPress: () => void;
}>) {
  const { colors } = useTheme();
  const palette = colors.dashboardSync;
  return (
    <Pressable
      testID="dashboard-summary-action"
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={description}
      onPress={onPress}
      style={[styles.manualLink, { borderColor: palette.innerBorder, backgroundColor: palette.linkBackground }]}
    >
      <View style={[styles.iconCircle, { backgroundColor: palette.iconBackground }]}>
        <IconSymbol name={icon} size={29} color={palette.accent} />
      </View>
      <View style={styles.manualText}>
        <ThemedText type="defaultSemiBold" style={{ color: palette.text }}>
          {title}
        </ThemedText>
        {description && <ThemedText style={[styles.manualDescription, { color: palette.text }]}>{description}</ThemedText>}
      </View>
      <IconSymbol name="chevron.right" size={20} color={palette.accent} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { width: '90%', marginTop: 30, marginBottom: 12, padding: 13, borderWidth: 1.5, borderRadius: 16, gap: 14 },
  heading: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  closeButton: { top: -16, right: -16 },
  countdown: { alignItems: 'center', paddingVertical: 4 },
  headingText: { flex: 1, gap: 4 },
  progressInformation: { gap: 4, minHeight: 44 },
  title: { fontSize: 21, lineHeight: 27, fontWeight: '700' },
  description: { fontSize: 14, lineHeight: 20 },
  iconCircle: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  stats: { flexDirection: 'row', gap: 12, padding: 8, borderRadius: 12 },
  stat: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  statCount: { fontSize: 29, lineHeight: 34, fontWeight: '700' },
  statLabel: { fontSize: 12, lineHeight: 17 },
  divider: { height: StyleSheet.hairlineWidth },
  xpRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, paddingHorizontal: 10 },
  xpLabel: { flex: 1 },
  xpBadge: { borderRadius: 999, paddingHorizontal: 8 },
  manualLink: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 12, borderWidth: 1 },
  manualText: { flex: 1, gap: 3 },
  manualDescription: { fontSize: 13, lineHeight: 19 },
});
