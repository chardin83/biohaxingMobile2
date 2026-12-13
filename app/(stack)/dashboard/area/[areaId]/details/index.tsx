import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme } from 'expo-router/react-navigation';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View, type ViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import AreaRelevanceSection from '@/components/sections/details/AreaRelevanceSection';
import CriticalThinkingSection from '@/components/sections/details/CriticalThinkingSection';
import DetailsTopSection from '@/components/sections/details/DetailsTopSection';
import InformationSection, { type InformationSectionRef } from '@/components/sections/details/InformationSection';
import TipGroupSection from '@/components/sections/details/TipGroupSection';
import { ThemedText } from '@/components/ThemedText';
import AIShortcut from '@/components/ui/AIShortcut';
import AppButton from '@/components/ui/AppButton';
import { CloseButton } from '@/components/ui/CloseButton';
import Container, { ContainerScrollRef } from '@/components/ui/Container';
import DiscreetButton from '@/components/ui/DiscreetButton';
import { IconSymbol } from '@/components/ui/IconSymbol';
import RadioButton from '@/components/ui/inputs/RadioButton';
import { NotFound } from '@/components/ui/NotFound';
import Notice from '@/components/ui/Notice';
import PremiumBottomSheet, { type PremiumBottomSheetRef } from '@/components/ui/PremiumBottomSheet';
import VerdictBottomSheet from '@/components/VerdictBottomSheet';
import { MAX_TIP_EDUCATION_XP } from '@/constants/tipXP';
import { areas } from '@/locales/areas';
import { useSupplements } from '@/locales/supplements';
import { tips } from '@/locales/tips';
import { getTargetDates } from '@/services/targetProgress/dateRange';
import SupplementList from '@/src/components/SupplementList';
import { useStorage } from '@/src/context/StorageContext';
import { Supplement } from '@/src/domain/Supplement';
import { PlanCategory } from '@/types/planCategory';
import { POSITIVE_VERDICTS } from '@/types/verdict';
import { toDateKey } from '@/utils/dateUtils';
import { getMealGoalUpdates } from '@/utils/mealsMissingGoalData';

import NutritionFoodsSection from './sections/NutritionFoodsSection';
import RelatedMetricsSection from './sections/RelatedMetricsSection';
import TargetsSection from './sections/TargetsSection';
import TimingInfoSection from './sections/TimingInfoSection';

function getAddPlanButtonTitleKey(isTrainingTip: boolean, isNutritionTip: boolean, isOtherTip: boolean) {
  if (isTrainingTip) return 'tipDetails.addTrainingGoal';
  if (isNutritionTip) return 'tipDetails.addNutritionGoal';
  if (isOtherTip) return 'tipDetails.addOtherGoal';
  return null;
}

export default function AreaDetailScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const premiumSheetRef = React.useRef<PremiumBottomSheetRef>(null);
  const informationRef = React.useRef<InformationSectionRef>(null);
  const containerRef = React.useRef<ContainerScrollRef>(null);
  const androidBlurTarget = React.useRef<ViewInstance>(null);
  const criticalThinkingRef = React.useRef<ViewInstance>(null);
  const scrollToReference = React.useCallback((target: ViewInstance) => {
    containerRef.current?.scrollToElement(target);
  }, []);
  const { bottom: bottomInset } = useSafeAreaInsets();
  const scrollToCriticalThinking = () => {
    const target = criticalThinkingRef.current;
    if (target) containerRef.current?.scrollToElement(target, { align: 'top', topOffset: 100 });
  };
  const { colors } = useTheme();
  const { areaId, tipId, fromPlan } = useLocalSearchParams<{
    areaId: string;
    tipId?: string;
    fromPlan?: string;
  }>();
  const supplements = useSupplements();
  const {
    recordTipView,
    incrementTipChat,
    viewedTips,
    setTipVerdict,
    plans,
    setPlans,
    addPlanTip,
    myLevel,
    nutritionXpClaims,
    dailyNutritionTracking,
    weeklyNutritionTracking,
    setWeeklyNutritionTracking,
  } = useStorage();

  const hasMainArea = areas.some(g => g.id === areaId);
  const findTip = (localTipId: string | undefined, searchAreaId: string) => {
    return localTipId ? tips.find(tipItem => tipItem.id === localTipId) : tips.find(tipItem => tipItem.areas.some(a => a.id === searchAreaId));
  };

  const tip = findTip(tipId, areaId);

  React.useEffect(() => {
    if (tip) recordTipView(tip.id);
  }, [recordTipView, tip]);

  let infoText: string;
  if (myLevel < (tip?.level ?? 0)) {
    infoText = t('tipDetails.lockedTipInfo');
  } else if (tip?.level === 1) {
    infoText = t('tipDetails.basicTipInfo');
  } else {
    infoText = t('tipDetails.unlockedTipInfo'); // Lägg till denna översättning!
  }

  const notFound = !hasMainArea || !tip;

  const titleKey = tip?.title;

  const planCategory = tip?.planCategory;
  const getPlanCategories = (category: PlanCategory | PlanCategory[] | undefined): PlanCategory[] => {
    if (Array.isArray(category)) {
      return category;
    }
    if (category) {
      return [category];
    }
    return [];
  };

  const planCategories: PlanCategory[] = React.useMemo(() => getPlanCategories(tip?.planCategory), [tip?.planCategory]);

  const supplementPlans = React.useMemo(() => plans.supplements ?? [], [plans.supplements]);
  const trainingPlans = plans.training;
  const nutritionPlans = plans.nutrition;
  const availablePlanCategories = React.useMemo(() => {
    const options = planCategories;
    return options;
  }, [planCategories]);

  const isTrainingTip = availablePlanCategories.includes('training');
  const isNutritionTip = availablePlanCategories.includes('nutrition');
  const isOtherTip = availablePlanCategories.includes('other');
  const effectiveTipId = tipId ?? tip?.id ?? null;
  type GoalPlanCategory = 'training' | 'nutrition' | 'other';
  const [justAddedPlanCategory, setJustAddedPlanCategory] = React.useState<GoalPlanCategory | null>(null);
  const [lateAddedAt, setLateAddedAt] = React.useState<Date | null>(null);

  React.useEffect(() => {
    setJustAddedPlanCategory(null);
    setLateAddedAt(null);
  }, [effectiveTipId]);

  const startOfTomorrow = (date: Date) => {
    const tomorrow = new Date(date);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    return tomorrow;
  };

  const handleAddTipPlanEntry = () => {
    if (!effectiveTipId) return;
    const category = getDefaultPlanCategory();
    if (!category || plans[category].some(entry => entry.tipId === effectiveTipId)) return;

    const now = new Date();
    const timestamp = now.toISOString();
    const offerTomorrow = (tip?.targetPeriod === 'daily' && now.getHours() >= 15) || (tip?.targetPeriod === 'weekly' && now.getDay() === 0);
    const startedAt = offerTomorrow ? startOfTomorrow(now).toISOString() : timestamp;
    addPlanTip({
      tipId: effectiveTipId,
      startedAt,
      createdBy: 'you',
      editedAt: timestamp,
      editedBy: 'you',
      planCategory: category,
    });
    setJustAddedPlanCategory(category);
    setLateAddedAt(offerTomorrow ? now : null);
  };

  const changeGoalStartDay = (tomorrow: boolean) => {
    if (!lateAddedAt || !justAddedPlanCategory || !effectiveTipId) return;
    const category = justAddedPlanCategory;
    const startedAt = (tomorrow ? startOfTomorrow(lateAddedAt) : lateAddedAt).toISOString();
    const editedAt = new Date().toISOString();
    setPlans(previous => ({
      ...previous,
      [category]: previous[category].map(entry => (entry.tipId === effectiveTipId ? { ...entry, startedAt, editedAt } : entry)),
    }));
  };

  const addPlanButtonTitleKey = getAddPlanButtonTitleKey(isTrainingTip, isNutritionTip, isOtherTip);
  const addPlanButtonTitle = addPlanButtonTitleKey ? t(addPlanButtonTitleKey) : '';

  const getDefaultPlanCategory = React.useCallback(() => {
    if (typeof planCategory === 'string' && (planCategory === 'training' || planCategory === 'nutrition' || planCategory === 'other')) {
      return planCategory;
    }
    const fallbackOption = availablePlanCategories.find(option => option === 'training' || option === 'nutrition' || option === 'other');
    return fallbackOption;
  }, [planCategory, availablePlanCategories]);

  const isTipInPlanCategory = React.useCallback(
    (target: 'training' | 'nutrition' | 'other') => {
      if (!effectiveTipId) return false;
      let list;
      if (target === 'training') {
        list = trainingPlans;
      } else if (target === 'nutrition') {
        list = nutritionPlans;
      } else {
        list = plans.other;
      }
      return list.some(entry => entry.tipId === effectiveTipId && entry.planCategory === target);
    },
    [effectiveTipId, nutritionPlans, trainingPlans, plans.other]
  );

  const isTipInTrainingPlan = React.useMemo(() => isTipInPlanCategory('training'), [isTipInPlanCategory]);
  const isTipInNutritionPlan = React.useMemo(() => isTipInPlanCategory('nutrition'), [isTipInPlanCategory]);
  const isTipInOtherPlan = React.useMemo(() => isTipInPlanCategory('other'), [isTipInPlanCategory]);
  const showAddedNotice = justAddedPlanCategory !== null && isTipInPlanCategory(justAddedPlanCategory);
  const todayKey = toDateKey(new Date());
  const addedPlan = justAddedPlanCategory ? plans[justAddedPlanCategory].find(entry => entry.tipId === effectiveTipId) : undefined;
  const addedStartDate = addedPlan ? toDateKey(new Date(addedPlan.startedAt)) : todayKey;
  const startsLater = addedStartDate > todayKey;
  const todayEntries = dailyNutritionTracking?.[todayKey]?.entries;
  const [weekStartISO] = getTargetDates(todayKey, 'weekly');
  const mealGoalUpdates = React.useMemo(() => {
    if (!showAddedNotice || startsLater || justAddedPlanCategory !== 'nutrition' || !effectiveTipId) return [];
    return getMealGoalUpdates(
      effectiveTipId,
      (todayEntries ?? []).filter(entry => entry.type === 'meal'),
      weeklyNutritionTracking?.[weekStartISO] ?? []
    );
  }, [showAddedNotice, startsLater, justAddedPlanCategory, effectiveTipId, todayEntries, weeklyNutritionTracking, weekStartISO]);
  const mealsToUpdate = mealGoalUpdates.filter(update => update.missingKeys.length > 0);

  React.useEffect(() => {
    const catalogUpdates = mealGoalUpdates.filter(update => Object.keys(update.catalogSignals).length > 0);
    if (!catalogUpdates.length) return;
    setWeeklyNutritionTracking(previous => {
      const contributions = [...(previous[weekStartISO] ?? [])];
      for (const { meal, catalogSignals } of catalogUpdates) {
        const index = contributions.findIndex(contribution => contribution.nutritionEntryId === meal.id);
        if (index < 0) {
          contributions.push({ nutritionEntryId: meal.id, date: todayKey, signals: catalogSignals });
        } else {
          const existing = contributions[index];
          contributions[index] = { ...existing, signals: { ...catalogSignals, ...existing.signals } };
        }
      }
      return { ...previous, [weekStartISO]: contributions };
    });
  }, [mealGoalUpdates, setWeeklyNutritionTracking, todayKey, weekStartISO]);

  React.useEffect(() => {
    if (showAddedNotice) containerRef.current?.scrollTo({ y: 0, animated: true });
  }, [showAddedNotice]);

  const currentTip = viewedTips?.find(v => v.tipId === tipId);
  const askedQuestions = currentTip?.askedQuestions || [];
  const educationXpEarned = currentTip?.xpEarned || 0;
  const nutritionXpEarned = React.useMemo(() => {
    if (!tip?.id) return 0;
    const raw = Object.values(nutritionXpClaims ?? {}).reduce((sum, claim) => {
      if (claim.tipId !== tip.id) {
        return sum;
      }
      const xp = Number.isFinite(claim.xp) ? claim.xp : 0;
      return sum + xp;
    }, 0);
    return raw;
  }, [nutritionXpClaims, tip?.id]);
  const totalXpEarned = educationXpEarned + nutritionXpEarned;
  const currentVerdict = currentTip?.verdict;
  const verdictSheetRef = React.useRef<BottomSheetModal>(null);
  const leaveAfterVerdictDismiss = React.useRef(false);
  const positiveVerdicts = React.useMemo(() => new Set(POSITIVE_VERDICTS), []);
  const isFavorite = React.useMemo(() => {
    if (!currentVerdict) return false;
    return positiveVerdicts.has(currentVerdict as any);
  }, [currentVerdict, positiveVerdicts]);

  const resolvedSupplements: Supplement[] = React.useMemo(() => {
    if (!tip?.supplements?.length) return [] as any[];
    return tip.supplements.map(ref => supplements?.find(s => s.id === ref.id)).filter(Boolean) as any[];
  }, [tip?.supplements, supplements]);

  const plannedSupplements = React.useMemo(() => {
    const ids = new Set<string>();
    const names = new Set<string>();
    (supplementPlans || []).forEach(plan => {
      if (Array.isArray(plan?.supplements)) {
        plan.supplements.forEach(entry => {
          const sup = entry?.supplement;
          if (sup?.id) ids.add(sup.id);
          if (sup?.name) names.add(sup.name);
        });
      }
    });
    return { ids, names };
  }, [supplementPlans]);

  const isTipSupplementScheduled = React.useMemo(() => {
    const refs = tip?.supplements || [];
    if (!refs.length) return false;
    return refs.some(ref => ref?.id && plannedSupplements.ids.has(ref.id));
  }, [tip?.supplements, plannedSupplements.ids]);

  const isTipInPlan = React.useMemo(() => {
    if (isTrainingTip && isTipInTrainingPlan) return true;
    if (isNutritionTip && isTipInNutritionPlan) return true;
    if (isOtherTip && isTipInOtherPlan) return true;
    if (isTipSupplementScheduled) return true;
    return false;
  }, [isTrainingTip, isNutritionTip, isTipInTrainingPlan, isTipInNutritionPlan, isOtherTip, isTipInOtherPlan, isTipSupplementScheduled]);

  // Show DiscreetButton only if supplement is scheduled and not in any other plan
  const showSupplementDiscreetButton = isTipSupplementScheduled && !isTipInTrainingPlan && !isTipInNutritionPlan && !isTipInOtherPlan;

  const planBadgeLabel = React.useMemo(() => {
    if (isTipInNutritionPlan && isTipSupplementScheduled) {
      return t('tipDetails.alreadyInNutritionAndSupplementPlan');
    }
    if (justAddedPlanCategory === 'nutrition' && isTipInNutritionPlan) {
      return t('tipDetails.addedToPlanNutrition');
    }
    if (justAddedPlanCategory === 'training' && isTipInTrainingPlan) {
      return t('tipDetails.addedToPlanTraining');
    }
    if (justAddedPlanCategory === 'other' && isTipInOtherPlan) {
      return t('tipDetails.addedToPlanOther');
    }
    if (isNutritionTip && isTipInNutritionPlan) {
      return t('tipDetails.alreadyInPlanNutrition');
    }
    if (isTrainingTip && isTipInTrainingPlan) {
      return t('tipDetails.alreadyInPlanTraining');
    }
    if (isOtherTip && isTipInOtherPlan) {
      return t('tipDetails.alreadyInPlanOther');
    }
    if (isTipSupplementScheduled) {
      return t('tipDetails.alreadyInPlanSupplement');
    }
    return t('tipDetails.alreadyInPlan');
  }, [
    justAddedPlanCategory,
    isNutritionTip,
    isTipInNutritionPlan,
    isTrainingTip,
    isTipInTrainingPlan,
    isOtherTip,
    isTipInOtherPlan,
    isTipSupplementScheduled,
    t,
  ]);

  const showTopPlanAction = React.useMemo(() => {
    if (isTrainingTip) return true;
    if (isNutritionTip) return true;
    if (isOtherTip) return true;
    if (isTipInPlan) return true;
    return false;
  }, [isTrainingTip, isNutritionTip, isOtherTip, isTipInPlan]);

  const handleVerdictPress = (verdict: 'interested' | 'startNow' | 'wantMore' | 'alreadyWorks' | 'notInterested' | 'noResearch' | 'testedFailed') => {
    if (areaId && tipId) {
      const xpGained = setTipVerdict(areaId, tipId, verdict as any);
      if (xpGained > 0) {
        console.log(`🎉 You gained ${xpGained} XP for your verdict!`);
      }
    }
  };

  const openVerdictSheet = React.useCallback(() => {
    console.log('openVerdictSheet called, ref=', !!verdictSheetRef.current);
    try {
      verdictSheetRef.current?.present();
    } catch (err) {
      console.warn('Failed to open verdict sheet', err);
    }
  }, []);

  const maxEducationXp = MAX_TIP_EDUCATION_XP;
  const progress = Math.min(educationXpEarned / maxEducationXp, 1);
  const progressLabel = educationXpEarned >= maxEducationXp ? `${t('common:tipDetails.fullyExplored')} 🎉` : `${educationXpEarned}/${maxEducationXp} XP`;

  if (notFound) {
    return <NotFound text="Goal not found." />;
  }

  return (
    <>
      <Container
        ref={containerRef}
        androidBlurTarget={androidBlurTarget}
        onScroll={() => informationRef.current?.checkVisibility()}
        scrollEventThrottle={100}
        background="gradient"
        gradientLocations={colors.gradients?.sunrise?.locations1 as any}
        showBackButton
        onBackPress={() => {
          if (currentVerdict) {
            router.back();
            return;
          }
          leaveAfterVerdictDismiss.current = true;
          openVerdictSheet();
        }}
      >
        {showAddedNotice && (
          <Notice variant="success" showIcon={false}>
            <View style={styles.noticeHeading}>
              <IconSymbol name="checkCircleOutline" size={24} color={colors.surfaceGreenIcon} />
              <ThemedText type="defaultSemiBold" style={styles.noticeHeadingTitle}>
                {t('common:plan.tipAddedTitle')}
              </ThemedText>
              <View style={styles.noticeClose}>
                <CloseButton onPress={() => setJustAddedPlanCategory(null)} accessibilityLabel={t('common:general.close')} />
              </View>
            </View>
            <ThemedText type="caption">{t('common:plan.tipAddedMessage', { tipName: t(`tips:${titleKey}`) })}</ThemedText>
            {lateAddedAt && (
              <View style={styles.startDayActions}>
                <ThemedText type="caption">{t(tip?.targetPeriod === 'weekly' ? 'common:plan.sundayStartQuestion' : 'common:plan.lateStartQuestion')}</ThemedText>
                <RadioButton indicatorPosition="left" selected={!startsLater} onPress={() => changeGoalStartDay(false)}>
                  <ThemedText>{t('common:plan.startToday')}</ThemedText>
                </RadioButton>
                <RadioButton indicatorPosition="left" selected={startsLater} onPress={() => changeGoalStartDay(true)}>
                  <ThemedText>{t('common:plan.startTomorrow')}</ThemedText>
                </RadioButton>
              </View>
            )}
            {mealsToUpdate.length > 0 && (
              <View style={styles.noticeWarning}>
                <IconSymbol name="warningOutline" size={20} color={colors.warning} />
                <View style={styles.noticeWarningText}>
                  <ThemedText type="defaultSemiBold" style={{ color: colors.text }}>
                    {t('common:plan.mealsToReanalyze', { count: mealsToUpdate.length })}
                  </ThemedText>
                  <ThemedText type="caption" style={{ color: colors.text }}>
                    {t('journal:nutritionLogger.copyAnalysis.journalWarning', { count: 1 })}
                  </ThemedText>
                </View>
              </View>
            )}
            <AppButton
              variant="primary"
              icon={mealsToUpdate.length ? 'sync' : 'calendar'}
              title={t(mealsToUpdate.length ? 'common:plan.updateLoggedMeals' : 'common:plan.showJournal', { count: mealsToUpdate.length })}
              style={styles.noticeButton}
              onPress={() =>
                router.push({
                  pathname: '/(tabs)/journal',
                  params: {
                    selectedDate: toDateKey(new Date()),
                    openTab: justAddedPlanCategory === 'nutrition' ? 'meal' : (justAddedPlanCategory ?? 'other'),
                    focusTipId: mealsToUpdate.length || startsLater ? undefined : effectiveTipId,
                    reanalyzeTipId: mealsToUpdate.length ? effectiveTipId : undefined,
                    focusRequestId: String(Date.now()),
                  },
                })
              }
            />
            {fromPlan === '1' && (
              <View style={styles.noticePlanLink}>
                <DiscreetButton title={t('common:plan.backToMyPlan') + ' ›'} onPress={() => router.dismissTo('/(tabs)/plan')} />
              </View>
            )}
          </Notice>
        )}

        <DetailsTopSection
          areaId={areaId}
          colors={colors}
          tip={tip}
          myLevel={myLevel}
          titleKey={titleKey}
          isFavorite={isFavorite}
          totalXpEarned={totalXpEarned}
          educationXpEarned={educationXpEarned}
          nutritionXpEarned={nutritionXpEarned}
          infoText={infoText}
          progress={progress}
          progressLabel={progressLabel}
          showTopPlanAction={showTopPlanAction}
          isTipInPlan={isTipInPlan}
          planBadgeLabel={planBadgeLabel}
          addPlanButtonTitle={addPlanButtonTitle}
          handleAddPlanEntry={handleAddTipPlanEntry}
          showSupplementDiscreetButton={showSupplementDiscreetButton}
        />

        {tip?.veganInfo && (
          <Notice variant="success" iconName="vegan" title={t(`tips:${tip.veganInfo}.title`)} message={t(`tips:${tip.veganInfo}.description`)} />
        )}

        <TargetsSection
          onFocusReference={scrollToReference}
          onDiscoverPremium={() => premiumSheetRef.current?.present()}
          tip={tip}
          colors={colors}
          t={t}
          onShowJournal={
            isTipInPlan
              ? () => {
                  let openTab = 'supplements';
                  if (isTipInTrainingPlan) openTab = 'training';
                  else if (isTipInNutritionPlan) openTab = 'meal';
                  else if (isTipInOtherPlan) openTab = 'other';
                  router.push({
                    pathname: '/(tabs)/journal',
                    params: {
                      selectedDate: toDateKey(new Date()),
                      openTab,
                      focusTipId: effectiveTipId,
                      focusRequestId: String(Date.now()),
                    },
                  });
                }
              : undefined
          }
        />

        {tip && <InformationSection key={tip.id} ref={informationRef} tipId={tip.id} description={tip.description} onFocusReference={scrollToReference} />}
        <TipGroupSection tip={tip} fromPlan={fromPlan} />
        <AreaRelevanceSection tip={tip} areaId={areaId} />
        <TimingInfoSection tip={tip} />
        {tip && (
          <View ref={criticalThinkingRef} collapsable={false}>
            <CriticalThinkingSection
              key={tip.id}
              askedQuestions={askedQuestions}
              tipTitle={t(`tips:${tip.title}`)}
              tipDescription={t(`tips:${tip.description.descriptionKey}`)}
              scrollRef={containerRef}
              onQuestionAnswered={questionType => {
                if (areaId && tipId) incrementTipChat(areaId, tipId, questionType);
              }}
            />
          </View>
        )}
        <RelatedMetricsSection tipId={effectiveTipId} />
        <VerdictBottomSheet
          verdictSheetRef={verdictSheetRef}
          snapPoints={['85%']}
          currentVerdict={currentVerdict}
          onVerdictPress={(v: any) => handleVerdictPress(v as any)}
          onDismiss={() => {
            if (leaveAfterVerdictDismiss.current) {
              leaveAfterVerdictDismiss.current = false;
              router.back();
            }
          }}
        />

        <NutritionFoodsSection tip={tip} />
        {(resolvedSupplements.length > 0 || supplementPlans?.some(p => Array.isArray(p.supplements) && p.supplements.length > 0)) && (
          <SupplementList supplements={resolvedSupplements} plannedSupplements={plannedSupplements} supplementPlans={supplementPlans} />
        )}
        <PremiumBottomSheet ref={premiumSheetRef} />
      </Container>
      {tip && <AIShortcut androidBlurTarget={androidBlurTarget} label={t('common:tipDetails.criticalThinking')} bottomInset={bottomInset} onPress={scrollToCriticalThinking} />}
    </>
  );
}

const styles = StyleSheet.create({
  noticeHeading: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 36, paddingRight: 36 },
  noticeClose: { position: 'absolute', top: -12, right: -12 },
  noticeHeadingTitle: { flex: 1 },
  noticeWarning: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: 12 },
  noticeWarningText: { flex: 1, gap: 2 },
  startDayActions: { marginTop: 10, gap: 8 },
  noticeButton: { marginTop: 10 },
  noticePlanLink: { alignItems: 'center', marginTop: 16 },
  favoriteChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    marginTop: 6,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 'auto',
  },
});
